import { inboxKeys, isManagedPage } from './managed-pages';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { postManagementSchema, profileKeySchema, reorderPhotos, resolvePhotoItems } from './profile-management';
import { isAmbassador, validatePostMediaPath, validatePostPhotoPath } from './posts';
import { seedPosts } from './seed-posts';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

export const seedPostStates = createServerFn({ method: 'GET' }).handler(async () => {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']; const url = process.env['SUPABASE_URL'];
  if (!key || !url) throw new Error('Posts unavailable.');
  const client = createClient<Database>(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers); if (key.startsWith('sb_')) headers.delete('Authorization'); headers.set('apikey', key); return fetch(input, { ...init, headers });
  } } });
  const result = await client.rpc('public_seed_post_states');
  if (result.error) throw new Error('Posts could not be loaded.');
  return result.data ?? [];
});

export const managePost = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => postManagementSchema.parse(i)).handler(async ({ data, context }) => {
  const seed = seedPosts.find(p => p.id === data.postId);
  const cloud = seed ? null : await context.supabase.from('posts').select('id,author_id,author_key,photos,video_path').eq('id', data.postId).eq('author_id', context.userId).maybeSingle();
  if (!seed && (!cloud?.data || cloud.error)) throw new Error('You cannot change this post.');
  const authorKey = seed ? (isAmbassador(seed.memberId) ? seed.memberId : 'justin-sports') : cloud?.data?.author_key || context.userId;
  const allowed = await context.supabase.rpc('can_use_chat_identity', { identity_key: authorKey });
  if (allowed.error || !allowed.data) throw new Error('You cannot change this post.');
  if (seed) {
    const result = await context.supabase.from('seed_post_overrides').upsert({ post_key: seed.id, owner_id: context.userId, author_key: authorKey,
      ...(data.action === 'edit' ? { content: data.text ?? '' } : data.action === 'delete' ? { deleted: true } : { archived: data.action === 'archive' }),
    });
    if (result.error) throw new Error('Post could not be updated.');
  } else {
    const edit: Database['public']['Tables']['posts']['Update'] = { content: data.text ?? '' };
    if (data.action === 'edit') {
      if (data.sport) edit.sport = data.sport;
      if (data.category) edit.category = data.category;
      if (data.region !== undefined) edit.region = data.region;
      if (data.photoOrder) { const photos = reorderPhotos(cloud?.data?.photos ?? [], data.photoOrder); if (!photos) throw new Error('Photos changed. Reopen and try again.'); edit.photos = photos; }
      if (data.photoItems) {
        const photos = resolvePhotoItems(cloud?.data?.photos ?? [], data.photoItems);
        if (!photos) throw new Error('Photos changed. Reopen and try again.');
        for (const item of data.photoItems) if (item.source === 'new' && !validatePostPhotoPath(item.path, context.userId)) throw new Error('These photos do not belong to you.');
        edit.photos = photos;
      }
      if (data.tags) edit.tags = data.tags;
      if (data.videoPoster !== undefined) {
        if (data.videoPoster && !validatePostPhotoPath(data.videoPoster, context.userId)) throw new Error('Invalid video cover.');
        edit.video_poster_path = data.videoPoster;
      }
      if (data.audio !== undefined) {
        if (data.audio && !validatePostMediaPath(data.audio, context.userId, 'audio')) throw new Error('Invalid music.');
        edit.audio_path = data.audio;
        edit.audio_name = data.audio ? data.audioName ?? '' : '';
      }
      const fresh = [...(data.photoItems ?? []).flatMap(item => item.source === 'new' ? [item.path] : []), data.videoPoster ?? '', data.audio ?? ''].filter(Boolean);
      if (fresh.length) {
        const check = await context.supabase.storage.from('member-media').createSignedUrls(fresh, 60);
        if (check.error || (check.data ?? []).length !== fresh.length || (check.data ?? []).some(item => item.error)) throw new Error('Upload your new media again.');
      }
      if (data.category === 'AI Ambassador' && !isAmbassador(authorKey)) throw new Error('This category is reserved for AI Ambassadors.');
      if (!edit.content && !(edit.photos ?? cloud?.data?.photos ?? []).length && !cloud?.data?.video_path) throw new Error('Keep some text, a photo or the video.');
    }
    const result = data.action === 'delete'
      ? await context.supabase.from('posts').delete().eq('id', data.postId).eq('author_id', context.userId).select('id').single()
      : await context.supabase.from('posts').update(data.action === 'edit' ? edit : { archived: data.action === 'archive' }).eq('id', data.postId).eq('author_id', context.userId).select('id').single();
    if (result.error) throw new Error('Post could not be updated.');
  }
  return { success: true };
});

export const listArchivedPosts = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => z.object({ profileKey: profileKeySchema }).parse(i)).handler(async ({ data, context }) => {
  if (data.profileKey !== context.userId) {
    const [role, identity] = await Promise.all([
      context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' }),
      context.supabase.from('managed_identities').select('id').eq('id', data.profileKey).eq('owner_id', context.userId).maybeSingle(),
    ]);
    if (!role.data || role.error || !identity.data || identity.error) throw new Error('This archive is private.');
  }
  const [cloud, seeds] = await Promise.all([
    context.supabase.from('posts').select('*').eq('author_id', context.userId).in('author_key', inboxKeys(data.profileKey)).eq('archived', true).order('created_at', { ascending: false }),
    context.supabase.from('seed_post_overrides').select('*').eq('owner_id', context.userId).in('author_key', inboxKeys(data.profileKey)).eq('archived', true).eq('deleted', false),
  ]);
  if (cloud.error || seeds.error) throw new Error('Archive could not be loaded.');
  const paths = (cloud.data ?? []).flatMap(p => [...p.photos, p.video_path, p.video_poster_path, p.audio_path].filter(Boolean));
  const signed = paths.length ? await context.supabase.storage.from('member-media').createSignedUrls(paths, 3600) : { data: [] };
  const urls = new Map((signed.data ?? []).map(p => [p.path, p.signedUrl]));
  return [
    ...(cloud.data ?? []).map(p => ({ id: p.id, memberId: p.author_key || p.author_id, sport: p.sport, category: p.category, region: p.region, text: p.content, photos: p.photos.map(path => urls.get(path) ?? '').filter(Boolean), video: urls.get(p.video_path) ?? '', videoPoster: urls.get(p.video_poster_path) ?? '', audio: urls.get(p.audio_path) ?? '', audioName: p.audio_name, tags: p.tags, createdAt: new Date(p.created_at).getTime(), likes: 0, time: '', cloud: true, archived: true })),
    ...(seeds.data ?? []).flatMap(s => { const original = seedPosts.find(p => p.id === s.post_key); return original ? [{ ...original, text: s.content ?? original.text, archived: true }] : []; }),
  ];
});