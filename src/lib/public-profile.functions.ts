import { createServerFn } from '@tanstack/react-start';
import { signProfileAvatars } from '@/lib/avatar-signing';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

export const getPublicProfile = createServerFn({ method: 'GET' })
  .inputValidator((input: { id: string }) => z.object({ id: z.string().max(100) }).parse(input))
  .handler(async ({ data }) => {
    const managed = data.id === 'justin-sports' || data.id === 'lin-yu' || data.id === 'jia-xin';
    if (!managed && !z.string().uuid().safeParse(data.id).success) return null;
    const url = process.env['SUPABASE_URL'];
    const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    if (!url || !key) throw new Error('Member profiles are temporarily unavailable.');
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
        headers.set('apikey', key);
        return fetch(input, { ...init, headers });
      } },
    });
    const result = managed
      ? await client.from('managed_identity_profiles').select('identity_id,name,label,bio,location,avatar_path').eq('identity_id',data.id).maybeSingle()
      : await client.from('profiles').select('id,name,label,bio,location,avatar_path').eq('id', data.id).maybeSingle();
    if (result.error) throw new Error('This member profile could not be loaded.');
    if (!result.data) return null;
    let avatar = '';
    if (result.data.avatar_path && managed) {
      const signed = await client.storage.from('member-media').createSignedUrl(result.data.avatar_path, 3600);
      if (!signed.error) avatar = signed.data.signedUrl;
    } else if (result.data.avatar_path) {
      avatar = (await signProfileAvatars([{ id: data.id, avatar_path: result.data.avatar_path }])).get(result.data.avatar_path) ?? '';
    }
    return { id: data.id, name: String(result.data.name), badge: String(result.data.label), bio: String(result.data.bio), location: String(result.data.location), avatar, handle: '', clubs: [], sessions: 0, followers: 0, following: 0 };
  });