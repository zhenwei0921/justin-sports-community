import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { clubIdSchema, clubMessageSchema, joinSchema } from '@/lib/club-chat';

export const loadClubChat = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubIdSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase;
  const mine = await db.from('club_members').select('user_id').eq('club_id', data.clubId).eq('user_id', context.userId).maybeSingle();
  if (mine.error) throw new Error('Club could not be loaded.');
  if (!mine.data) return { joined: false, members: 0, messages: [] as { id: string; name: string; mine: boolean; content: string; createdAt: string }[] };
  const [members, msgs] = await Promise.all([
    db.from('club_members').select('user_id', { count: 'exact', head: true }).eq('club_id', data.clubId),
    db.from('club_messages').select('id,user_id,content,created_at').eq('club_id', data.clubId).order('created_at', { ascending: false }).limit(100),
  ]);
  if (members.error || msgs.error) throw new Error('Group chat could not be loaded.');
  const ids = [...new Set((msgs.data ?? []).map(m => m.user_id))];
  const profiles = ids.length ? await db.from('profiles').select('id,name').in('id', ids) : { data: [], error: null };
  if (profiles.error) throw new Error('Member names could not be loaded.');
  const names = new Map((profiles.data ?? []).map(p => [p.id, p.name]));
  return { joined: true, members: members.count ?? 0, messages: (msgs.data ?? []).reverse().map(m => ({ id: m.id, name: names.get(m.user_id) ?? 'Member', mine: m.user_id === context.userId, content: m.content, createdAt: m.created_at })) };
});

export const setClubMembership = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => joinSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase;
  const r = data.join
    ? await db.from('club_members').upsert({ club_id: data.clubId, user_id: context.userId }, { onConflict: 'club_id,user_id', ignoreDuplicates: true })
    : await db.from('club_members').delete().eq('club_id', data.clubId).eq('user_id', context.userId);
  if (r.error) throw new Error('Membership could not be updated.');
  return { ok: true };
});

export const sendClubMessage = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubMessageSchema.parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.from('club_messages').insert({ club_id: data.clubId, user_id: context.userId, content: data.content });
  if (r.error) throw new Error('Join the club to post in its group chat.');
  return { ok: true };
});
