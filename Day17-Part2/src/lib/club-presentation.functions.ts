import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { clubLevelSchema, saveClubLevelSchema, clubLevelMap } from '@/lib/club-presentation';
import { clubIdSchema } from '@/lib/club-chat';
import { findMerchant } from '@/lib/catalog';
import { getMemberClub } from '@/lib/member-clubs.functions';
import { resolvePeople } from '@/lib/identity-display';
export const getClubLevel = createServerFn({ method: 'GET' }).inputValidator(i => z.object({ clubId: z.string().max(80) }).parse(i)).handler(async ({ data }) => {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Club levels unavailable.');
  const db = createClient(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) h.delete('Authorization'); h.set('apikey', key); return fetch(input, { ...init, headers: h }); } } });
  const r = await db.from('club_levels').select('level').eq('club_id', data.clubId).maybeSingle();
  if (r.error) throw new Error('Club level unavailable.');
  const level = clubLevelSchema.safeParse(r.data?.level); return level.success ? level.data : null;
});
/** Every club's level in one read, so Plaza cards, the console and community headers share one cached query. */
export const listClubLevels = createServerFn({ method: 'GET' }).handler(async () => {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Club levels unavailable.');
  const db = createClient(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) h.delete('Authorization'); h.set('apikey', key); return fetch(input, { ...init, headers: h }); } } });
  const r = await db.from('club_levels').select('club_id,level').limit(1000);
  if (r.error) throw new Error('Club levels unavailable.');
  return clubLevelMap(r.data ?? []);
});
export const saveClubLevel = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => saveClubLevelSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase;
  const [identity, manager] = await Promise.all([db.rpc('can_use_chat_identity', { identity_key: data.identity }), db.rpc('is_club_manager_as', { _club: data.clubId, _key: data.identity })]);
  if (identity.error || manager.error || !identity.data || !manager.data) throw new Error('Only this club’s managers can change its level.');
  const r = await db.from('club_levels').upsert({ club_id: data.clubId, level: data.level });
  if (r.error) throw new Error('Club level could not be saved.'); return { ok: true };
});
export const getClubShareInfo = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubIdSchema.parse(i)).handler(async ({ data, context }) => {
  const allowed = await context.supabase.rpc('can_use_chat_identity', { identity_key: data.identity });
  if (!allowed.data || allowed.error) throw new Error('Identity unavailable.');
  const merchant = findMerchant(data.clubId); const club = merchant ? null : await getMemberClub({ data: { id: data.clubId } });
  if (!merchant && !club) return null;
  const people = await resolvePeople(context.supabase, [data.clubId]); const person = people.get(data.clubId);
  const base = merchant ?? club; if (!base) return null;
  const membership = await context.supabase.rpc('is_club_member_as', { _club: data.clubId, _key: data.identity });
  const browsable = await context.supabase.rpc('club_is_browsable', { _club: data.clubId });
  const counts = membership.data || browsable.data ? await context.supabase.from('club_members').select('member_key', { count: 'exact', head: true }).eq('club_id', data.clubId).eq('status', 'approved') : null;
  return { name: person?.name || base.name, logo: person?.avatar || club?.logo || '', cover: club?.cover || merchant?.image || '', sport: base.sport, region: base.region, members: counts && !counts.error ? counts.count : null };
});
