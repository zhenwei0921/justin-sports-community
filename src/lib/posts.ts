import { z } from 'zod';

export const postCategories = ['Training', 'Nutrition', 'Gear Review', 'Recovery', 'Lifestyle', 'AI Ambassador'] as const;
export const postTagSchema = z.object({ kind: z.enum(['product', 'event', 'merchant']), id: z.string().trim().min(1).max(100) });
export const cloudPostSchema = z.object({
  identity: z.enum(['justin-sports', 'lin-yu']).optional(),
  video: z.string().max(500).default(''),
  audio: z.string().max(500).default(''),
  audioName: z.string().max(200).default(''),
  sport: z.string().trim().min(1).max(50),
  category: z.enum(postCategories),
  region: z.string().trim().max(50),
  text: z.string().trim().max(1500),
  photos: z.array(z.string().max(500)).max(20),
  tags: z.array(postTagSchema).max(10),
}).refine(p => Boolean(p.text || p.photos.length || p.video), 'Add text or photos.');
export function validatePostPhotoPath(path: string, userId: string) {
  return path.startsWith(`${userId}/posts/`) && !path.split('/').some(part => part === '..' || part === '.') && /\.(jpe?g|png|webp)$/i.test(path);
}
export const commentSchema = z.object({ postId: z.string().uuid(), text: z.string().trim().min(1).max(500) });
export const followSchema = z.object({ key: z.string().trim().min(1).max(100), active: z.boolean() });
export const likeSchema = z.object({ postId: z.string().uuid(), active: z.boolean() });

export function validatePostMediaPath(path: string, userId: string, kind: 'video' | 'audio') {
  return path.startsWith(`${userId}/posts/`) && !path.split('/').some(part => part === '..' || part === '.') && (kind === 'video' ? /\.(mp4|webm|mov)$/i : /\.(mp3|m4a|wav|ogg|webm)$/i).test(path);
}
