import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { createClubSchema, isMemberClubId, memberClubId, type MemberClub } from '@/lib/member-clubs';

function publicClient() {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Clubs are temporarily unavailable.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
    const h = new Headers(init?.headers);
    if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) h.delete('Authorization');
    h.set('apikey', key); return fetch(input, { ...init, headers: h });
  } } });
}
type Row = { id: string; name: string; kind: string; sport: string; region: string; bio: string; address: string; hours: string; owner_id: string; owner_key: string | null };
const toClub = (r: Row): MemberClub => ({ id: r.id, name: r.name, kind: r.kind as MemberClub['kind'], sport: r.sport, region: r.region, bio: r.bio, address: r.address, hours: r.hours, ownerId: r.owner_id, ownerKey: r.owner_key ?? r.owner_id });
const cols = 'id,name,kind,sport,region,bio,address,hours,owner_id,owner_key';

export const listMemberClubs = createServerFn({ method: 'GET' }).handler(async () => {
  const r = await publicClient().from('member_clubs').select(cols).order('created_at', { ascending: false }).limit(200);
  if (r.error) throw new Error('Clubs could not be loaded.');
  return (r.data as Row[]).map(toClub);
});

export const getMemberClub = createServerFn({ method: 'GET' }).inputValidator((i: { id: string }) => z.object({ id: z.string().max(80) }).parse(i)).handler(async ({ data }) => {
  if (!isMemberClubId(data.id)) return null;
  const r = await publicClient().from('member_clubs').select(cols).eq('id', data.id).maybeSingle();
  if (r.error) throw new Error('This club could not be loaded.');
  return r.data ? toClub(r.data as Row) : null;
});

export const createMemberClub = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => createClubSchema.parse(i)).handler(async ({ data, context }) => {
  const id = memberClubId(data.name, crypto.randomUUID());
  const { identity, ...club } = data;
  const r = await context.supabase.from('member_clubs').insert({ id, owner_id: context.userId, owner_key: identity ?? context.userId, ...club });
  if (r.error) throw new Error('Your club could not be created. Please try again.');
  return { id };
});
