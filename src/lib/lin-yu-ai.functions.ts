import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { enquirySchema } from './lin-yu-ai';

export const ENQUIRY_TAG = '[Lin Yu AI enquiry] ';

export const loadAiHistory = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const conversation = await context.supabase.from('ai_conversations').select('id').eq('user_id', context.userId).maybeSingle();
  if (conversation.error) throw new Error('Your conversation could not be loaded.');
  if (!conversation.data) return [];
  const messages = await context.supabase.from('ai_messages').select('ui_id,role,parts').eq('conversation_id', conversation.data.id).order('created_at');
  if (messages.error) throw new Error('Your conversation could not be loaded.');
  return (messages.data ?? []).map(m => ({ id: m.ui_id, role: m.role, parts: m.parts }));
});

export const submitTeamEnquiry = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => enquirySchema.parse(input)).handler(async ({ data, context }) => {
  const thread = await context.supabase.rpc('open_direct_thread', { sender: context.userId, recipient: 'justin-sports' });
  if (thread.error || !thread.data) throw new Error('Team messaging is currently unavailable.');
  const message = await context.supabase.from('direct_messages').insert({ thread_id: thread.data, sender_key: context.userId, sender_user: context.userId, content: `${ENQUIRY_TAG}${data.text}`.slice(0, 2000) }).select('id').single();
  if (message.error) throw new Error('Your enquiry could not be sent.');
  return { threadId: thread.data };
});
// Management-only list of team enquiries forwarded by Lin Yu AI; RLS limits rows to threads the caller may read.
export const loadEnquiries = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ identity: z.string().min(1).max(100) }).parse(input)).handler(async ({ data, context }) => {
  if (data.identity !== 'justin-sports') return [];
  const { data: isAdmin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (!isAdmin) return [];
  const rows = await context.supabase.from('direct_messages').select('id,thread_id,sender_key,content,created_at,read_at').like('content', '[Lin Yu AI enquiry]%').order('created_at', { ascending: false }).limit(100);
  if (rows.error) throw new Error('Enquiries could not be loaded.');
  const ids = [...new Set(rows.data.map(r => r.sender_key))];
  const names = ids.length ? await context.supabase.from('profiles').select('id,name').in('id', ids) : { data: [] as { id: string; name: string }[] };
  const byName = new Map((names.data ?? []).map(n => [n.id, n.name]));
  return rows.data.map(r => ({ ...r, content: r.content.slice(ENQUIRY_TAG.length), name: byName.get(r.sender_key) ?? 'Member' }));
});
