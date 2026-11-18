import { createServerFn } from '@tanstack/react-start';
import { signProfileAvatars } from '@/lib/avatar-signing';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { findMerchant } from '@/lib/catalog';
import { isMemberClubId } from '@/lib/member-clubs';

export type FollowPerson = { key: string; name: string; badge: string; avatar: string };

// Public follower/following lists: only display fields (name, label, displayed avatar) are returned.
export const getFollowList = createServerFn({ method: 'GET' })
  .inputValidator((input: { key: string; direction: 'followers' | 'following' }) => z.object({ key: z.string().trim().min(1).max(100), direction: z.enum(['followers', 'following']) }).parse(input))
  .handler(async ({ data }) => {
    const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    if (!url || !key) throw new Error('This list is temporarily unavailable.');
    const client = createClient(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
        headers.set('apikey', key);
        return fetch(input, { ...init, headers });
      } },
    });
    let keys: string[] = [];
    if (data.direction === 'followers') {
      const r = await client.from('follows').select('follower_key,created_at').eq('followed_key', data.key).order('created_at', { ascending: false }).limit(200);
      if (r.error) throw new Error('This list could not be loaded.');
      keys = r.data.map(f => f.follower_key);
    } else {
      const r = await client.from('follows').select('followed_key,created_at').eq('follower_key', data.key).order('created_at', { ascending: false }).limit(200);
      if (r.error) throw new Error('This list could not be loaded.');
      keys = r.data.map(f => f.followed_key);
    }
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

export type ProfileClub = { id: string; name: string; kind: string; region: string; sport: string; image?: string | undefined; title?: string };

/** Clubs a profile has really joined (approved memberships), resolved to display fields only. */
export const getProfileClubs = createServerFn({ method: 'GET' })
  .inputValidator((input: { key: string }) => z.object({ key: z.string().trim().min(1).max(100) }).parse(input))
  .handler(async ({ data }): Promise<ProfileClub[]> => {
    const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    if (!url || !key) throw new Error('Clubs are temporarily unavailable.');
    const client = createClient(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
        headers.set('apikey', key);
        return fetch(input, { ...init, headers });
      } },
    });
    const r = await client.rpc('profile_clubs', { profile_key: data.key });
    if (r.error) throw new Error('Clubs could not be loaded.');
    const joined: string[] = (r.data ?? []).map((row: { club_id: string }) => row.club_id);
    // Clubs this profile created always appear on its profile, even before a membership row exists.
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.key);
    const owned = data.key ? await client.from('member_clubs').select('id').eq('owner_key', data.key).order('created_at', { ascending: false }) : { data: [], error: null };
    if (owned.error) throw new Error('Clubs could not be loaded.');
    const ids = [...new Set([...(owned.data ?? []).map((row: { id: string }) => row.id), ...joined])];
    const memberIds = ids.filter(isMemberClubId);
    const created = memberIds.length ? await client.from('member_clubs').select('id,name,kind,region,sport').in('id', memberIds) : { data: [], error: null };
    if (created.error) throw new Error('Clubs could not be loaded.');
    const tr = await client.rpc('profile_club_titles', { profile_key: data.key });
    const titles = new Map<string, string>((tr.data ?? []).map((row: { club_id: string; title: string; title_style: string }) => [row.club_id, `${row.title_style}|${row.title}`]));
    return ids.flatMap(id => {
      const title = titles.get(id) ?? '';
      const m = findMerchant(id);
      if (m) return [{ id, name: m.name, kind: m.kind, region: m.region, sport: m.sport, image: m.image, title }];
      const c = (created.data ?? []).find((row: { id: string }) => row.id === id);
      return c ? [{ id, name: c.name, kind: c.kind, region: c.region, sport: c.sport, title }] : [];
    });
  });
