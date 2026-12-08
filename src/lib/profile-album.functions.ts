import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { albumChangeSchema, profileKeySchema, validAlbumPath } from './profile-management';

export const loadProfileAlbum = createServerFn({ method: 'GET' }).inputValidator(i => z.object({ profileKey: profileKeySchema }).parse(i)).handler(async ({ data }) => {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']; const url = process.env['SUPABASE_URL'];
  if (!key || !url) throw new Error('Album unavailable.');
  const client = createClient<Database>(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers); if (key.startsWith('sb_')) headers.delete('Authorization'); headers.set('apikey', key); return fetch(input, { ...init, headers });
  } } });
  const result = await client.from('profile_album_items').select('source_key,path,caption,hidden,owner_id').eq('profile_key', data.profileKey).order('created_at');
  if (result.error) throw new Error('Album could not be loaded.');
  // Storage has no open read for album files: sign only displayed photos that sit in their owner's own folder.
  const paths = (result.data ?? []).filter(p => !p.hidden && p.path && p.path.startsWith(`${p.owner_id}/`) && !p.path.split('/').some(s => s === '' || s === '.' || s === '..')).map(p => p.path);
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const signed = paths.length ? await supabaseAdmin.storage.from('member-media').createSignedUrls(paths, 3600) : { data: [] };
  const urls = new Map((signed.data ?? []).map(p => [p.path, p.signedUrl]));
  return (result.data ?? []).map(p => ({ source_key: p.source_key, caption: p.caption, hidden: p.hidden, src: urls.get(p.path) ?? '' }));
});

export const changeProfileAlbum = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => albumChangeSchema.parse(i)).handler(async ({ data, context }) => {
  const allowed = await context.supabase.rpc('can_use_chat_identity', { identity_key: data.profileKey });
  if (allowed.error || !allowed.data) throw new Error('You cannot edit this album.');
  if (data.path) {
    if (!validAlbumPath(data.path, context.userId) || data.sourceKey !== data.path) throw new Error('Invalid album photo.');
    const file = await context.supabase.storage.from('member-media').createSignedUrl(data.path, 60);
    if (file.error) throw new Error('Upload your photo again.');
  }
  const row: Database['public']['Tables']['profile_album_items']['Insert'] = {
    owner_id: context.userId, profile_key: data.profileKey, source_key: data.sourceKey, hidden: data.hidden,
    ...(data.path ? { path: data.path } : {}),
    ...(data.caption !== undefined ? { caption: data.caption } : {}),
  };
  const result = await context.supabase.from('profile_album_items').upsert(row, { onConflict: 'profile_key,source_key' });
  if (result.error) throw new Error('Album could not be saved.');
  return { success: true };
});