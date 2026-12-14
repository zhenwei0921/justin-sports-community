import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { communityBrandSchema, createClubSchema, isMemberClubId, memberClubId, validClubImagePath, type MemberClub } from '@/lib/member-clubs';

function publicClient() {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Clubs are temporarily unavailable.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
    const h = new Headers(init?.headers);
    if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) h.delete('Authorization');
    h.set('apikey', key); return fetch(input, { ...init, headers: h });
  } } });
}
type Row = { id: string; name: string; kind: string; sport: string; region: string; bio: string; address: string; hours: string; owner_id: string; owner_key: string | null; logo_path: string; cover_path: string };
const toClub = (r: Row): MemberClub => ({ id: r.id, name: r.name, kind: r.kind as MemberClub['kind'], sport: r.sport, region: r.region, bio: r.bio, address: r.address, hours: r.hours, ownerId: r.owner_id, ownerKey: r.owner_key ?? r.owner_id, logoPath: r.logo_path, coverPath: r.cover_path });
const cols = 'id,name,kind,sport,region,bio,address,hours,owner_id,owner_key,logo_path,cover_path';

export const listMemberClubs = createServerFn({ method: 'GET' }).handler(async () => {
  const r = await publicClient().from('member_clubs').select(cols).order('created_at', { ascending: false }).limit(200);
  if (r.error) throw new Error('Clubs could not be loaded.');
  return signClubs(r.data as Row[]);
});

export const getMemberClub = createServerFn({ method: 'GET' }).inputValidator((i: { id: string }) => z.object({ id: z.string().max(80) }).parse(i)).handler(async ({ data }) => {
  if (!isMemberClubId(data.id)) return null;
  const r = await publicClient().from('member_clubs').select(cols).eq('id', data.id).maybeSingle();
  if (r.error) throw new Error('This club could not be loaded.');
  return r.data ? (await signClubs([r.data as Row]))[0] ?? null : null;
});

export const createMemberClub = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => createClubSchema.parse(i)).handler(async ({ data, context }) => {
  await validateBranding(context.supabase, data, context.userId);
  const id = memberClubId(data.name, crypto.randomUUID());
  const { identity, ...club } = data;
  const r = await context.supabase.from('member_clubs').insert({ id, owner_id: context.userId, owner_key: identity ?? context.userId, ...club });
  if (r.error) throw new Error('Your club could not be created. Please try again.');
  return { id };
});

async function signClubs(rows: Row[]) {
  const paths = rows.flatMap(r => [r.logo_path, r.cover_path]).filter(Boolean);
  const signed = paths.length ? await publicClient().storage.from('member-media').createSignedUrls(paths, 3600) : { data: [] };
  const urls = new Map((signed.data ?? []).map(s => [s.path, s.signedUrl]));
  return rows.map(r => ({ ...toClub(r), logo: urls.get(r.logo_path) ?? '', cover: urls.get(r.cover_path) ?? '' }));
}
async function validateBranding(client: ReturnType<typeof publicClient>, data: { logo_path: string; cover_path: string }, owner: string) {
  const paths = [data.logo_path, data.cover_path].filter(Boolean);
  if (paths.some(p => !validClubImagePath(p, owner))) throw new Error('Invalid club photo.');
  if (paths.length) { const check = await client.storage.from('member-media').createSignedUrls(paths, 60); if (check.error || check.data?.some(s => s.error)) throw new Error('Upload your club photos again.'); }
}
export const listOwnedClubs = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const r = await context.supabase.from('member_clubs').select(cols).eq('owner_id', context.userId).order('created_at', { ascending: false }).limit(200);
  if (r.error) throw new Error('Your clubs could not be loaded.');
  return signClubs(r.data as Row[]);
});
export const updateMemberClub = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(i => createClubSchema.omit({ identity: true }).extend({ id: z.string().refine(isMemberClubId) }).parse(i))
  .handler(async ({ data, context }) => {
    const { id, ...club } = data;
    await validateBranding(context.supabase, club, context.userId);
    const r = await context.supabase.from('member_clubs').update(club).eq('id', id).eq('owner_id', context.userId).select('id').single();
    if (r.error) throw new Error('You cannot edit this club.');
    return { id: r.data.id };
  });
/** Community page pictures, kept apart from the club's merchant page; public display fields only. */
export const getCommunityBrand = createServerFn({ method: 'GET' }).inputValidator((i: { id: string }) => z.object({ id: z.string().max(80) }).parse(i)).handler(async ({ data }) => {
  const empty = { logo: '', cover: '', logoPath: '', coverPath: '' };
  if (!isMemberClubId(data.id)) return empty;
  const db = publicClient();
  const r = await db.from('club_settings').select('community_logo_path,community_cover_path').eq('club_id', data.id).maybeSingle();
  if (r.error) throw new Error('Community pictures could not be loaded.');
  const logoPath = r.data?.community_logo_path ?? ''; const coverPath = r.data?.community_cover_path ?? '';
  const paths = [logoPath, coverPath].filter(Boolean);
  const signed = paths.length ? await db.storage.from('member-media').createSignedUrls(paths, 3600) : { data: [] };
  const urls = new Map((signed.data ?? []).map(s => [s.path, s.signedUrl]));
  return { logo: urls.get(logoPath) ?? '', cover: urls.get(coverPath) ?? '', logoPath, coverPath };
});
export const saveCommunityBrand = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => communityBrandSchema.parse(i)).handler(async ({ data, context }) => {
  const owned = await context.supabase.from('member_clubs').select('id').eq('id', data.clubId).eq('owner_id', context.userId).maybeSingle();
  if (owned.error || !owned.data) throw new Error('Only the club owner can change community pictures.');
  await validateBranding(context.supabase, data, context.userId);
  const r = await context.supabase.from('club_settings').upsert({ club_id: data.clubId, community_logo_path: data.logo_path, community_cover_path: data.cover_path, updated_at: new Date().toISOString() }).select('club_id').single();
  if (r.error) throw new Error('Community pictures could not be saved.');
  return { ok: true };
});
