import { createServerFn } from '@tanstack/react-start';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { resolvePeople } from '@/lib/identity-display';
import { inboxKeys, managedPages, ownInboxKey, pageLabel } from '@/lib/managed-pages';
import { peopleSearchSchema, likePattern, rankPeople, canSendAs, canReadChat, inboxIdentitySchema, openChatSchema, threadSchema, sendMessageSchema, readMessagesSchema, notificationSchema, validChatAttachmentPath } from '@/lib/inbox';

type Client = SupabaseClient<Database>;
const keyList = (identity: string) => `(${inboxKeys(identity).join(',')})`;
async function threadSide(client: Client, identity: string, threadId: string) {
  const thread = await client.from('direct_threads').select('first_key,second_key').eq('id',threadId).maybeSingle();
  const own = thread.data && canReadChat(identity,thread.data.first_key,thread.data.second_key) ? identity : thread.data ? ownInboxKey(identity,thread.data.first_key,thread.data.second_key) : null;
  if (thread.error || !own) throw new Error('This conversation is private.');
  return own;
}
async function authorize(client: Client, identity: string) {
  const result = await client.rpc('can_use_chat_identity', { identity_key: identity });
  if (result.error || !result.data) throw new Error('This identity is unavailable.');
}
export const loadInbox = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => inboxIdentitySchema.parse(input)).handler(async ({ data,context }) => {
  const client = context.supabase;
  await authorize(client,data.identity);
  const [threads, notices] = await Promise.all([
    client.from('direct_threads').select('id,first_key,second_key,updated_at').or(`first_key.in.${keyList(data.identity)},second_key.in.${keyList(data.identity)}`).order('updated_at',{ ascending:false }).limit(100),
    client.from('member_notifications').select('id,recipient_key,actor_key,kind,target_id,created_at,read_at').eq('recipient_user',context.userId).neq('kind','message').order('created_at',{ascending:false}).limit(100),
  ]);
  if (threads.error || notices.error) throw new Error('Your Inbox could not be loaded.');
  const side = (t: { first_key: string; second_key: string }) => ownInboxKey(data.identity,t.first_key,t.second_key) ?? data.identity;
  const keys = (threads.data ?? []).map(t => t.first_key === side(t) ? t.second_key : t.first_key);
  const orderIds = (notices.data ?? []).filter(n => n.kind === 'store_order').map(n => n.target_id).filter(id => /^[0-9a-f-]{36}$/i.test(id));
  const orderRows = orderIds.length ? await (client as any).from('store_orders').select('id,order_number,status').eq('buyer_id', context.userId).in('id', orderIds) : { data: [], error: null };
  if (orderRows.error) throw new Error('Your order notifications could not be loaded.');
  const orderMap = new Map<string, { id:string; order_number:string; status:string }>((orderRows.data ?? []).map((o: { id:string; order_number:string; status:string }) => [o.id, o]));
  const people = await resolvePeople(client,[...keys,...(notices.data ?? []).filter(n => n.kind !== 'store_order').map(n => n.actor_key)]);
  const chats = await Promise.all((threads.data ?? []).map(async t => {
    const [last,unread] = await Promise.all([
      client.from('direct_messages').select('content,created_at,attachment_kind,attachment_name').eq('thread_id',t.id).order('created_at',{ascending:false}).limit(1).maybeSingle(),
      client.from('direct_messages').select('id',{ count:'exact',head:true }).eq('thread_id',t.id).neq('sender_key',side(t)).is('read_at',null),
    ]);
    if (last.error || unread.error) throw new Error('Your chats could not be loaded.');
    const own = side(t); const key = t.first_key === own ? t.second_key : t.first_key;
    return { id:t.id,key,own,name:pageLabel(data.identity,own)+(people.get(key)?.name || 'Member'),avatar:people.get(key)?.avatar ?? '',preview:last.data?.content ?? '',previewKind:last.data?.attachment_kind ?? null,previewName:last.data?.attachment_name ?? null,updatedAt:t.updated_at,unread:unread.count ?? 0 };
  }));
  return { chats,notifications:(notices.data ?? []).map(n => { const order = n.kind === 'store_order' ? orderMap.get(n.target_id) : undefined; return { ...n,orderNumber:order?.order_number ?? null,orderStatus:order?.status ?? null,actorName:n.kind === 'store_order' ? 'JustIn Store' : pageLabel(data.identity,n.recipient_key)+(people.get(n.actor_key)?.name || 'Member'),actorAvatar:n.kind === 'store_order' ? '' : people.get(n.actor_key)?.avatar ?? '' }; }) };
});
export const openChat = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => openChatSchema.parse(input)).handler(async ({ data,context }) => {
  await authorize(context.supabase,data.identity);
  const sender = data.as ?? data.identity;
  if (!canSendAs(data.identity,sender,inboxKeys(data.identity))) throw new Error('You cannot send as this identity.');
  const result = await context.supabase.rpc('open_direct_thread',{sender,recipient:data.recipient});
  if (result.error || !result.data) throw new Error('This member does not have a messaging account yet.');
  return { id:result.data };
});
export const loadMessages = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => threadSchema.parse(input)).handler(async ({ data,context }) => {
  await authorize(context.supabase,data.identity);
  const own = await threadSide(context.supabase,data.identity,data.threadId);
  const result = await context.supabase.from('direct_messages').select('id,sender_key,content,created_at,read_at,delivered_at,attachment_path,attachment_kind,attachment_name').eq('thread_id',data.threadId).order('created_at',{ascending:false}).limit(200);
  if (result.error) throw new Error('Messages could not be loaded.');
  // Participation is verified above; the database only allows attachment paths inside this thread's folder.
  const paths = (result.data ?? []).flatMap(m => m.attachment_path ? [m.attachment_path] : []);
  const urls = new Map<string,string>();
  if (paths.length) {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const signed = await supabaseAdmin.storage.from('member-media').createSignedUrls(paths,600);
    for (const s of signed.data ?? []) if (s.path && s.signedUrl) urls.set(s.path,s.signedUrl);
  }
  return (result.data ?? []).map(({ attachment_path, ...m }) => ({ ...m, sender_key: m.sender_key === own ? data.identity : m.sender_key, attachment_url: attachment_path ? urls.get(attachment_path) ?? null : null })).reverse();
});
export const sendMessage = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => sendMessageSchema.parse(input)).handler(async ({ data,context }) => {
  await authorize(context.supabase,data.identity);
  const own = await threadSide(context.supabase,data.identity,data.threadId);
  const file = data.attachment;
  if (file && !validChatAttachmentPath(file.path,context.userId,data.threadId)) throw new Error('This attachment is not allowed.');
  const content = data.text || `📎 ${file?.name ?? ''}`;
  const result = await context.supabase.from('direct_messages').insert({ thread_id:data.threadId,sender_key:own,sender_user:context.userId,content,attachment_path:file?.path ?? null,attachment_kind:file?.kind ?? null,attachment_name:file?.name ?? null }).select('id').single();
  if (result.error) throw new Error('Your message could not be sent. Please try again.');
  return { id:result.data.id };
});
export const markChatRead = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => readMessagesSchema.parse(input)).handler(async ({data,context}) => {
  const own = await threadSide(context.supabase,data.identity,data.threadId);
  const result = await context.supabase.rpc('mark_visible_direct_messages_read',{thread:data.threadId,identity_key:own,message_ids:data.messageIds});
  if (result.error) throw new Error('Read status could not be saved.');
  return { success:true };
});
export const markNotificationsRead = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => inboxIdentitySchema.parse(input)).handler(async ({ data,context }) => {
  const pending = await context.supabase.from('member_notifications').select('recipient_key').eq('recipient_user',context.userId).is('read_at',null).neq('kind','message');
  if (pending.error) throw new Error('Notifications could not be updated.');
  const keys = [...new Set((pending.data ?? []).map(row => row.recipient_key))];
  const results = await Promise.all(keys.map(key => context.supabase.rpc('read_member_notifications',{ identity_key:key })));
  if (results.some(r => r.error)) throw new Error('Notifications could not be updated.');
  return { success:true };
});
export const markNotificationRead = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(input => notificationSchema.parse(input)).handler(async ({data,context}) => {
  const notice = await context.supabase.from('member_notifications').select('recipient_key').eq('id',data.notificationId).eq('recipient_user',context.userId).maybeSingle();
  if (notice.error || !notice.data) throw new Error('This notification is unavailable.');
  const key = notice.data.recipient_key;
  const result = await context.supabase.rpc('read_member_notification',{identity_key:key,notification_id:data.notificationId});
  if(result.error) throw new Error('Notification could not be updated.');
  return {success:true};
});
export const inboxUnreadCount = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => inboxIdentitySchema.parse(input)).handler(async ({data,context}) => {
  await authorize(context.supabase,data.identity);
  const client=context.supabase;
  // This poll runs on every signed-in device, so it is also the moment incoming direct messages count as delivered.
  await client.rpc('mark_direct_messages_delivered');
  const [threads,notices]=await Promise.all([
    client.from('direct_threads').select('id').or(`first_key.in.${keyList(data.identity)},second_key.in.${keyList(data.identity)}`),
    client.from('member_notifications').select('id',{count:'exact',head:true}).eq('recipient_user',context.userId).neq('kind','message').is('read_at',null),
  ]);
  if(threads.error||notices.error) throw new Error('Notifications unavailable.');
  // Group chats: messages from others since this identity last opened each group.
  const groups=await client.from('group_chat_members').select('chat_id,member_key,last_read_at').in('member_key',inboxKeys(data.identity)).eq('user_id',context.userId);
  const groupCounts=await Promise.all((groups.data ?? []).map(g=>client.from('group_chat_messages').select('id',{count:'exact',head:true}).eq('chat_id',g.chat_id).neq('sender_key',g.member_key).gt('created_at',g.last_read_at)));
  const groupUnread=groupCounts.reduce((n,r)=>n+(r.count ?? 0),0);
  const ids=(threads.data ?? []).map(t=>t.id);
  if(!ids.length) return (notices.count ?? 0)+groupUnread;
  const unread=await client.from('direct_messages').select('id',{count:'exact',head:true}).in('thread_id',ids).not('sender_key','in',keyList(data.identity)).is('read_at',null);
  if(unread.error) throw new Error('Messages unavailable.');
  return (notices.count ?? 0)+(unread.count ?? 0)+groupUnread;
});
/** People, pages and clubs the member can start a chat with, found by real name. Only public display fields are returned. */
export const searchChatPeople = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => peopleSearchSchema.parse(input)).handler(async ({ data,context }) => {
  const db = context.supabase;
  await authorize(db,data.identity);
  const q = data.query; let keys: string[];
  if (!q) {
    const [following,followers] = await Promise.all([
      db.from('follows').select('followed_key').eq('follower_key',data.identity).limit(30),
      db.from('follows').select('follower_key').eq('followed_key',data.identity).limit(30),
    ]);
    keys = ['justin-sports',...(following.data ?? []).map(r => r.followed_key),...(followers.data ?? []).map(r => r.follower_key)];
  } else {
    const pattern = likePattern(q); const lower = q.toLowerCase();
    const [personal,managed,pages,clubs] = await Promise.all([
      db.from('profiles').select('id').ilike('name',pattern).limit(15),
      db.from('managed_identity_profiles').select('identity_id').ilike('name',pattern).limit(5),
      db.from('managed_page_profiles').select('page_key').ilike('name',pattern).limit(8),
      db.from('member_clubs').select('id').ilike('name',pattern).limit(8),
    ]);
    if (personal.error) throw new Error('Search is unavailable.');
    keys = [...(personal.data ?? []).map(r => r.id),...(managed.data ?? []).map(r => r.identity_id),...(pages.data ?? []).map(r => r.page_key),...(clubs.data ?? []).map(r => r.id),...managedPages().filter(p => p.name.toLowerCase().includes(lower)).slice(0,10).map(p => p.id)];
  }
  const unique = [...new Set(keys)].filter(k => k && k !== data.identity);
  const people = await resolvePeople(db,unique);
  const found = unique.flatMap(k => { const p = people.get(k); return p?.name && (!q || p.name.toLowerCase().includes(q.toLowerCase())) ? [{ key:k,name:p.name,badge:p.badge,avatar:p.avatar }] : []; });
  return (q ? rankPeople(found,q) : found).slice(0,20);
});
