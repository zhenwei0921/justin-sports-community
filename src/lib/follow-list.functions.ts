import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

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
      const r = await client.from('follows').select('follower_id,created_at').eq('followed_key', data.key).order('created_at', { ascending: false }).limit(200);
      if (r.error) throw new Error('This list could not be loaded.');
      keys = r.data.map(f => f.follower_id);
    } else {
      if (!z.string().uuid().safeParse(data.key).success) return [] as FollowPerson[];
      const r = await client.from('follows').select('followed_key,created_at').eq('follower_id', data.key).order('created_at', { ascending: false }).limit(200);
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
    await Promise.all([...rows.entries()].filter(([, r]) => r.avatar_path).map(async ([k, r]) => {
      const s = await client.storage.from('member-media').createSignedUrl(r.avatar_path, 3600);
      if (!s.error) signed.set(k, s.data.signedUrl);
    }));
    return keys.map(k => { const r = rows.get(k); return { key: k, name: r?.name ?? '', badge: r?.label ?? '', avatar: signed.get(k) ?? '' }; }) as FollowPerson[];
  });
