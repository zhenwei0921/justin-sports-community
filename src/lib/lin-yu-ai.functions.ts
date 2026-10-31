import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { enquirySchema } from './lin-yu-ai';
import type { UIMessage } from 'ai';

export const loadAiHistory = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const conversation = await context.supabase.from('ai_conversations').select('id').eq('user_id', context.userId).maybeSingle();
  if (conversation.error) throw new Error('Your conversation could not be loaded.');
  if (!conversation.data) return [] as UIMessage[];
  const messages = await context.supabase.from('ai_messages').select('ui_id,role,parts').eq('conversation_id', conversation.data.id).order('created_at');
  if (messages.error) throw new Error('Your conversation could not be loaded.');
  return (messages.data ?? []).map(m => ({ id: m.ui_id, role: m.role, parts: m.parts })) as UIMessage[];
});

export const submitTeamEnquiry = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => enquirySchema.parse(input)).handler(async ({ data, context }) => {
  const thread = await context.supabase.rpc('open_direct_thread', { sender: context.userId, recipient: 'justin-sports' });
  if (thread.error || !thread.data) throw new Error('Team messaging is currently unavailable.');
  const message = await context.supabase.from('direct_messages').insert({ thread_id: thread.data, sender_key: context.userId, sender_user: context.userId, content: data.text }).select('id').single();
  if (message.error) throw new Error('Your enquiry could not be sent.');
  return { threadId: thread.data };
});