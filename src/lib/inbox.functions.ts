import { createServerFn } from '@tanstack/react-start';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { canReadChat, inboxIdentitySchema, openChatSchema, threadSchema, sendMessageSchema, readMessagesSchema, notificationSchema } from '@/lib/inbox';

type Client = SupabaseClient<Database>;
async function authorize(client: Client, identity: string) {
  const result = await client.rpc('can_use_chat_identity', { identity_key: identity });
  if (result.error || !result.data) throw new Error('This identity is unavailable.');
}
async function names(client: Client, keys: string[]) {
  const ids = keys.filter(k => /^[0-9a-f-]{36}$/i.test(k));
  const managedKeys = keys.filter(k => !ids.includes(k));
  const [personal, managed] = await Promise.all([
    ids.length ? client.from('profiles').select('id,name').in('id',ids) : Promise.resolve({ data:[],error:null }),
    managedKeys.length ? client.from('managed_identity_profiles').select('identity_id,name').in('identity_id',managedKeys) : Promise.resolve({data:[],error:null}),
  ]);
  if (personal.error || managed.error) throw new Error('Member names could not be loaded.');
  return new Map([...personal.data ?? [], ...managed.data ?? []].map(p => ['id' in p ? p.id : p.identity_id,p.name]));
}
export const loadInbox = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => inboxIdentitySchema.parse(input)).handler(async ({ data,context }) => {
  const client = context.supabase;
  await authorize(client,data.identity);
  const [threads, notices] = await Promise.all([
    client.from('direct_threads').select('id,first_key,second_key,updated_at').or(`first_key.eq.${data.identity},second_key.eq.${data.identity}`).order('updated_at',{ ascending:false }).limit(100),
    client.from('member_notifications').select('id,actor_key,kind,target_id,created_at,read_at').eq('recipient_key',data.identity).neq('kind','message').order('created_at',{ascending:false}).limit(100),
  ]);
  if (threads.error || notices.error) throw new Error('Your Inbox could not be loaded.');
  const keys = (threads.data ?? []).map(t => t.first_key === data.identity ? t.second_key : t.first_key);
  const byName = await names(client,[...keys,...(notices.data ?? []).map(n => n.actor_key)]);
  const chats = await Promise.all((threads.data ?? []).map(async t => {
    const [last,unread] = await Promise.all([
      client.from('direct_messages').select('content,created_at').eq('thread_id',t.id).order('created_at',{ascending:false}).limit(1).maybeSingle(),
      client.from('direct_messages').select('id',{ count:'exact',head:true }).eq('thread_id',t.id).neq('sender_key',data.identity).is('read_at',null),
    ]);
    if (last.error || unread.error) throw new Error('Your chats could not be loaded.');
    const key = t.first_key === data.identity ? t.second_key : t.first_key;
    return { id:t.id,key,name:byName.get(key) ?? 'Member',preview:last.data?.content ?? '',updatedAt:t.updated_at,unread:unread.count ?? 0 };
  }));
  return { chats,notifications:(notices.data ?? []).map(n => ({ ...n,actorName:byName.get(n.actor_key) ?? 'Member' })) };
});
export const openChat = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => openChatSchema.parse(input)).handler(async ({ data,context }) => {
  await authorize(context.supabase,data.identity);
  const result = await context.supabase.rpc('open_direct_thread',{sender:data.identity,recipient:data.recipient});
  if (result.error || !result.data) throw new Error('This member does not have a messaging account yet.');
  return { id:result.data };
});
export const loadMessages = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => threadSchema.parse(input)).handler(async ({ data,context }) => {
  await authorize(context.supabase,data.identity);
  const thread = await context.supabase.from('direct_threads').select('first_key,second_key').eq('id',data.threadId).maybeSingle();
  if (thread.error || !thread.data || !canReadChat(data.identity,thread.data.first_key,thread.data.second_key)) throw new Error('This conversation is private.');
  const result = await context.supabase.from('direct_messages').select('id,sender_key,content,created_at,read_at').eq('thread_id',data.threadId).order('created_at',{ascending:false}).limit(200);
  if (result.error) throw new Error('Messages could not be loaded.');
  return (result.data ?? []).reverse();
});
export const sendMessage = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => sendMessageSchema.parse(input)).handler(async ({ data,context }) => {
  await authorize(context.supabase,data.identity);
  const thread = await context.supabase.from('direct_threads').select('first_key,second_key').eq('id',data.threadId).maybeSingle();
  if (thread.error || !thread.data || !canReadChat(data.identity,thread.data.first_key,thread.data.second_key)) throw new Error('This conversation is private.');
  const result = await context.supabase.from('direct_messages').insert({ thread_id:data.threadId,sender_key:data.identity,sender_user:context.userId,content:data.text }).select('id').single();
  if (result.error) throw new Error('Your message could not be sent. Please try again.');
  return { id:result.data.id };
});
export const markChatRead = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => readMessagesSchema.parse(input)).handler(async ({data,context}) => {
  const result = await context.supabase.rpc('mark_visible_direct_messages_read',{thread:data.threadId,identity_key:data.identity,message_ids:data.messageIds});
  if (result.error) throw new Error('Read status could not be saved.');
  return { success:true };
});
export const markNotificationsRead = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => inboxIdentitySchema.parse(input)).handler(async ({ data,context }) => {
  const result = await context.supabase.rpc('read_member_notifications',{ identity_key:data.identity });
  if (result.error) throw new Error('Notifications could not be updated.');
  return { success:true };
});
export const markNotificationRead = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(input => notificationSchema.parse(input)).handler(async ({data,context}) => {
  const result = await context.supabase.rpc('read_member_notification',{identity_key:data.identity,notification_id:data.notificationId});
  if(result.error) throw new Error('Notification could not be updated.');
  return {success:true};
});
export const inboxUnreadCount = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => inboxIdentitySchema.parse(input)).handler(async ({data,context}) => {
  await authorize(context.supabase,data.identity);
  const client=context.supabase;
  const [threads,notices]=await Promise.all([
    client.from('direct_threads').select('id').or(`first_key.eq.${data.identity},second_key.eq.${data.identity}`),
    client.from('member_notifications').select('id',{count:'exact',head:true}).eq('recipient_key',data.identity).neq('kind','message').is('read_at',null),
  ]);
  if(threads.error||notices.error) throw new Error('Notifications unavailable.');
  const ids=(threads.data ?? []).map(t=>t.id);
  if(!ids.length) return notices.count ?? 0;
  const unread=await client.from('direct_messages').select('id',{count:'exact',head:true}).in('thread_id',ids).neq('sender_key',data.identity).is('read_at',null);
  if(unread.error) throw new Error('Messages unavailable.');
  return (notices.count ?? 0)+(unread.count ?? 0);
});