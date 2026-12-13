import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { PRIVACY_LISTS, setPrivacySchema, type ListAccess, type PrivacyLevel } from '@/lib/profile-privacy';
import { signProfileAvatars } from '@/lib/avatar-signing';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { findMerchant } from '@/lib/catalog';
import { isMemberClubId } from '@/lib/member-clubs';

/** Publishable-key client that forwards the signed-in viewer's token (if any), so privacy checks know who is looking. */
function viewerClient() {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('This list is temporarily unavailable.');
  const header = getRequest()?.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const viewer = token && token !== key ? token : '';
  return createClient(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      headers.set('apikey', key);
      if (viewer) headers.set('Authorization', `Bearer ${viewer}`);
      else if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      return fetch(input, { ...init, headers });
    } },
  });
}

export type FollowPerson = { key: string; name: string; badge: string; avatar: string };

// Public follower/following lists: only display fields (name, label, displayed avatar) are returned.
export const getFollowList = createServerFn({ method: 'GET' })
  .inputValidator((input: { key: string; direction: 'followers' | 'following' }) => z.object({ key: z.string().trim().min(1).max(100), direction: z.enum(['followers', 'following']) }).parse(input))
  .handler(async ({ data }) => {
    const client = viewerClient();
    // The database returns nothing when the profile hides this list from the viewer.
    const r = await client.rpc('profile_follow_keys', { profile_key: data.key, direction: data.direction });
    if (r.error) throw new Error('This list could not be loaded.');
    const keys: string[] = (r.data ?? []).map((row: { key: string }) => row.key);
    const uuids = keys.filter(k => z.string().uuid().safeParse(k).success);
    const others = keys.filter(k => !uuids.includes(k));
    const [profiles, managed] = await Promise.all([
      uuids.length ? client.from('profiles').select('id,name,label,avatar_path').in('id', uuids) : Promise.resolve({ data: [], error: null }),
      others.length ? client.from('managed_identity_profiles').select('identity_id,name,label,avatar_path').in('identity_id', others) : Promise.resolve({ data: [], error: null }),
    ]);
    if (profiles.error || managed.error) throw new Error('This list could not be loaded.');
    const rows = new Map<string, { name: string; label: string; avatar_path: string }>();
    for (const p of profiles.data ?? []) rows.set(p.id, p);
    for (const m of managed.data ?? []) rows.set(m.identity_id, m);
    const signed = new Map<string, string>();
    const personalUrls = await signProfileAvatars(profiles.data ?? []);
    for (const p of profiles.data ?? []) { const u = personalUrls.get(p.avatar_path); if (u) signed.set(p.id, u); }
    await Promise.all((managed.data ?? []).filter(r => r.avatar_path).map(r => [r.identity_id, r] as const).map(async ([k, r]) => {
      const s = await client.storage.from('member-media').createSignedUrl(r.avatar_path, 3600);
      if (!s.error) signed.set(k, s.data.signedUrl);
    }));
    return keys.map(k => { const r = rows.get(k); return { key: k, name: r?.name ?? '', badge: r?.label ?? '', avatar: signed.get(k) ?? '' }; }) as FollowPerson[];
  });

export type ProfileClub = { id: string; name: string; kind: string; region: string; sport: string; image?: string | undefined; title?: string; role?: 'owner' | 'admin' | 'moderator' | 'member'; official?: boolean };

/** Clubs a profile has really joined (approved memberships), resolved to display fields only. */
export const getProfileClubs = createServerFn({ method: 'GET' })
  .inputValidator((input: { key: string }) => z.object({ key: z.string().trim().min(1).max(100) }).parse(input))
  .handler(async ({ data }): Promise<ProfileClub[]> => {
    const client = viewerClient();
    const access = await client.rpc('can_view_profile_list', { _profile: data.key, _list: 'clubs' });
    if (access.error) throw new Error('Clubs could not be loaded.');
    if (access.data !== true) return [];
    const r = await client.rpc('profile_clubs', { profile_key: data.key });
    if (r.error) throw new Error('Clubs could not be loaded.');
    const joined: string[] = (r.data ?? []).map((row: { club_id: string }) => row.club_id);
    // Clubs this profile created always appear on its profile, even before a membership row exists.
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.key);
    const owned = data.key ? await client.from('member_clubs').select('id').eq('owner_key', data.key).order('created_at', { ascending: false }) : { data: [], error: null };
    if (owned.error) throw new Error('Clubs could not be loaded.');
    const ids = [...new Set([...(owned.data ?? []).map((row: { id: string }) => row.id), ...joined])];
    const memberIds = ids.filter(isMemberClubId);
    const created = memberIds.length ? await client.from('member_clubs').select('id,name,kind,region,sport,owner_key,owner_id').in('id', memberIds) : { data: [], error: null };
    if (created.error) throw new Error('Clubs could not be loaded.');
    const tr = await client.rpc('profile_club_titles', { profile_key: data.key });
    // Role in each club: creator = owner, otherwise the stored membership role (read server-side; only the role is exposed, and only after the Clubs privacy check above).
    // Same rule as the club community: a member-created club belongs to its creator; every official / catalog club belongs to JustIn Sports.
    const ownerOf = (id: string) => { const row = (created.data ?? []).find((r: { id: string }) => r.id === id) as { owner_key: string | null; owner_id: string } | undefined; return row ? (row.owner_key || row.owner_id) : 'justin-sports'; };
    const ownedIds = new Set(ids.filter(id => ownerOf(id) === data.key));
    const roleRows = await (await import('@/integrations/supabase/client.server')).supabaseAdmin.from('club_members').select('club_id,role').eq('member_key', data.key).eq('status', 'approved');
    const roles = new Map<string, string>((roleRows.data ?? []).map(row => [row.club_id, row.role]));
    const roleOf = (id: string): NonNullable<ProfileClub['role']> => ownedIds.has(id) ? 'owner' : roles.get(id) === 'admin' ? 'admin' : roles.get(id) === 'moderator' ? 'moderator' : 'member';
    const titles = new Map<string, string>((tr.data ?? []).map((row: { club_id: string; title: string; title_style: string }) => [row.club_id, `${row.title_style}|${row.title}`]));
    return ids.flatMap(id => {
      const title = titles.get(id) ?? '';
      const m = findMerchant(id);
      if (m) return [{ id, name: m.name, kind: m.kind, region: m.region, sport: m.sport, image: m.image, title, role: roleOf(id) }];
      const c = (created.data ?? []).find((row: { id: string }) => row.id === id);
      return c ? [{ id, name: c.name, kind: c.kind, region: c.region, sport: c.sport, title, role: roleOf(id) }] : [];
    });
  });

/** Who may open each profile list, plus the owner's chosen levels. */
export const getProfileListAccess = createServerFn({ method: 'GET' })
  .inputValidator((input: { key: string }) => z.object({ key: z.string().trim().min(1).max(100) }).parse(input))
  .handler(async ({ data }): Promise<ListAccess> => {
    const client = viewerClient();
    const [row, ...checks] = await Promise.all([
      client.rpc('profile_list_privacy', { _key: data.key }),
      ...PRIVACY_LISTS.map(list => client.rpc('can_view_profile_list', { _profile: data.key, _list: list })),
    ]);
    if (row.error || checks.some(c => c.error)) throw new Error('Privacy settings could not be loaded.');
    return Object.fromEntries(PRIVACY_LISTS.map((list, i) => [list, { level: ((row.data as Record<string, string>[] | null)?.[0]?.[list] ?? 'public') as PrivacyLevel, allowed: checks[i]?.data === true }])) as ListAccess;
  });

export const setProfileListPrivacy = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(i => setPrivacySchema.parse(i))
  .handler(async ({ data, context }) => {
    const allowed = await context.supabase.rpc('can_use_chat_identity', { identity_key: data.profileKey });
    if (allowed.error || allowed.data !== true) throw new Error('Only the profile owner can change this.');
    const row: { profile_key: string; owner_id: string; updated_at: string } & Partial<Record<'followers' | 'following' | 'sessions' | 'clubs', string>> = { profile_key: data.profileKey, owner_id: context.userId, updated_at: new Date().toISOString() };
    row[data.list] = data.level;
    const r = await context.supabase.from('profile_privacy').upsert(row, { onConflict: 'profile_key' });
    if (r.error) throw new Error('Privacy setting could not be saved.');
    return { ok: true };
  });
