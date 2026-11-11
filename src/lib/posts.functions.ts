import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { cloudPostSchema, commentSchema, followSchema, likeSchema, validatePostPhotoPath, validatePostMediaPath } from '@/lib/posts';
import type { Database } from '@/integrations/supabase/types';
import type { PostTag } from '@/lib/community';
import { seedPosts } from './seed-posts';

function publicClient() {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Community posts are temporarily unavailable.');
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
}

export type CloudPost = {
  id: string; memberId: string; sport: string; category: string; region: string; text: string;
  photos: string[]; video?: string; audio?: string; audioName?: string; tags: PostTag[]; createdAt: number; likes: number; commentCount: number; cloud: true;
  author: { name: string; badge: string; avatar: string };
};

export const listCloudPosts = createServerFn({ method: 'GET' }).handler(async (): Promise<CloudPost[]> => {
  const client = publicClient();
  const result = await client.from('posts').select('id,author_id,author_key,sport,category,region,content,photos,video_path,audio_path,audio_name,tags,created_at').eq('archived', false).order('created_at', { ascending: false }).limit(60);
  if (result.error) throw new Error('Community posts could not be loaded.');
  const posts = result.data ?? [];
  if (!posts.length) return [];
  const ids = posts.map(p => p.id);
  const authorIds = [...new Set(posts.map(p => p.author_id))];
  const [likes, comments, authors, managed] = await Promise.all([
    client.from('post_likes').select('post_id').in('post_id', ids),
    client.from('post_comments').select('post_id').in('post_id', ids),
    client.from('profiles').select('id,name,label,avatar_path').in('id', authorIds),
    client.from('managed_identity_profiles').select('identity_id,name,label,avatar_path'),
  ]);
  if (likes.error || comments.error || authors.error || managed.error) throw new Error('Community posts could not be loaded.');
  const paths = posts.flatMap(p => [...p.photos, p.video_path, p.audio_path].filter(Boolean));
  const signed = paths.length ? await client.storage.from('member-media').createSignedUrls(paths, 3600) : { data: [] };
  const urlByPath = new Map((signed.data ?? []).map(s => [s.path, s.signedUrl]));
  const avatarPaths = [...(authors.data ?? []), ...(managed.data ?? [])].map(a => a.avatar_path).filter(Boolean);
  const signedAvatars = avatarPaths.length ? await client.storage.from('member-media').createSignedUrls(avatarPaths, 3600) : { data: [] };
  const avatarByPath = new Map((signedAvatars.data ?? []).map(s => [s.path, s.signedUrl]));
  const authorById = new Map((authors.data ?? []).map(a => [a.id, a]));
  return posts.map(p => {
    const author = managed.data?.find(a => a.identity_id === p.author_key) ?? authorById.get(p.author_id);
    return {
      id: p.id, memberId: p.author_key || p.author_id, sport: p.sport, category: p.category, region: p.region,
      text: p.content, video: urlByPath.get(p.video_path) ?? '', audio: urlByPath.get(p.audio_path) ?? '', audioName: p.audio_name, photos: p.photos.map(path => urlByPath.get(path) ?? '').filter(Boolean),
      tags: (p.tags as PostTag[] | null) ?? [], createdAt: new Date(p.created_at).getTime(),
      likes: (likes.data ?? []).filter(l => l.post_id === p.id).length,
      commentCount: (comments.data ?? []).filter(c => c.post_id === p.id).length,
      cloud: true as const,
      author: { name: author?.name ?? 'Member', badge: author?.label ?? 'user', avatar: author?.avatar_path ? avatarByPath.get(author.avatar_path) ?? '' : '' },
    };
  });
});

export const createPost = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => cloudPostSchema.parse(input)).handler(async ({ data, context }) => {
  for (const path of data.photos) if (!validatePostPhotoPath(path, context.userId)) throw new Error('These photos do not belong to you.');
  if (data.video && !validatePostMediaPath(data.video, context.userId, 'video')) throw new Error('Invalid video.');
  if (data.audio && !validatePostMediaPath(data.audio, context.userId, 'audio')) throw new Error('Invalid music.');
  if (data.identity) {
    const admin = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    const identity = await context.supabase.from('managed_identities').select('id').eq('owner_id', context.userId).eq('id', data.identity).maybeSingle();
    if (admin.error || !admin.data || identity.error || !identity.data) throw new Error('You cannot publish as this identity.');
  }
  const media = [...data.photos, data.video, data.audio].filter(Boolean);
  if (media.length) {
    const check = await context.supabase.storage.from('member-media').createSignedUrls(media, 60);
    if (check.error || (check.data ?? []).length !== media.length || (check.data ?? []).some(s => s.error)) throw new Error('Some photos could not be found. Please upload them again.');
  }
  const inserted = await context.supabase.from('posts').insert({ author_id: context.userId, author_key: data.identity ?? context.userId, video_path: data.video, audio_path: data.audio, audio_name: data.audioName, sport: data.sport, category: data.category, region: data.region, content: data.text, photos: data.photos, tags: data.tags }).select('id').single();
  if (inserted.error) throw new Error('Your post could not be published. Please try again.');
  return { id: inserted.data.id };
});

export const toggleLike = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => likeSchema.parse(input)).handler(async ({ data, context }) => {
  const result = data.active
    ? await context.supabase.from('post_likes').upsert({ post_id: data.postId, user_id: context.userId })
    : await context.supabase.from('post_likes').delete().eq('post_id', data.postId).eq('user_id', context.userId);
  if (result.error) throw new Error('This could not be saved. Please try again.');
  return { success: true };
});

export const toggleSave = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => likeSchema.parse(input)).handler(async ({ data, context }) => {
  const result = data.active
    ? await context.supabase.from('post_saves').upsert({ post_id: data.postId, user_id: context.userId })
    : await context.supabase.from('post_saves').delete().eq('post_id', data.postId).eq('user_id', context.userId);
  if (result.error) throw new Error('This could not be saved. Please try again.');
  return { success: true };
});

export const toggleSeedSave = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => z.object({ postId: z.string().min(1).max(100), active: z.boolean() }).parse(i)).handler(async ({ data, context }) => {
  if (!seedPosts.some(p => p.id === data.postId)) throw new Error('Post not found.');
  const result = data.active ? await context.supabase.from('saved_seed_posts').upsert({ user_id: context.userId, post_key: data.postId }) : await context.supabase.from('saved_seed_posts').delete().eq('user_id', context.userId).eq('post_key', data.postId);
  if (result.error) throw new Error('Could not save this post.');
  return { success: true };
});

export const toggleFollow = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => followSchema.parse(input)).handler(async ({ data, context }) => {
  const result = data.active
    ? await context.supabase.from('follows').upsert({ follower_id: context.userId, followed_key: data.key })
    : await context.supabase.from('follows').delete().eq('follower_id', context.userId).eq('followed_key', data.key);
  if (result.error) throw new Error('This could not be saved. Please try again.');
  return { success: true };
});

export const getMyPostState = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [likes, saves, follows, seedSaves] = await Promise.all([
    context.supabase.from('post_likes').select('post_id').eq('user_id', context.userId),
    context.supabase.from('post_saves').select('post_id').eq('user_id', context.userId),
    context.supabase.from('follows').select('followed_key').eq('follower_id', context.userId),
    context.supabase.from('saved_seed_posts').select('post_key').eq('user_id', context.userId),
  ]);
  if (likes.error || saves.error || follows.error || seedSaves.error) throw new Error('Your activity could not be loaded.');
  return { liked: (likes.data ?? []).map(l => l.post_id), saved: [...(saves.data ?? []).map(s => s.post_id), ...(seedSaves.data ?? []).map(s => s.post_key)], followed: (follows.data ?? []).map(f => f.followed_key) };
});

export const addComment = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => commentSchema.parse(input)).handler(async ({ data, context }) => {
  const result = await context.supabase.from('post_comments').insert({ post_id: data.postId, user_id: context.userId, content: data.text });
  if (result.error) throw new Error('Your comment could not be posted. Please try again.');
  return { success: true };
});

export const listComments = createServerFn({ method: 'GET' }).inputValidator((input: { postId: string }) => z.object({ postId: z.string().uuid() }).parse(input)).handler(async ({ data }) => {
  const client = publicClient();
  const result = await client.from('post_comments').select('id,content,created_at,user_id').eq('post_id', data.postId).order('created_at').limit(100);
  if (result.error) throw new Error('Comments could not be loaded.');
  const comments = result.data ?? [];
  const authorIds = [...new Set(comments.map(c => c.user_id))];
  const authors = authorIds.length ? await client.from('profiles').select('id,name').in('id', authorIds) : { data: [] };
  const nameById = new Map((authors.data ?? []).map(a => [a.id, a.name]));
  return comments.map(c => ({ id: c.id, name: nameById.get(c.user_id) ?? 'Member', text: c.content, createdAt: new Date(c.created_at).getTime() }));
});

export const getFollowCounts = createServerFn({ method: 'GET' }).inputValidator((input: { key: string }) => z.object({ key: z.string().min(1).max(100) }).parse(input)).handler(async ({ data }) => {
  const result = await publicClient().rpc('profile_follow_counts', { profile_key: data.key });
  if (result.error) throw new Error('Follow counts could not be loaded.');
  return result.data?.[0] ?? { followers: 0, following: 0 };
});
