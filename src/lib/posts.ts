import { z } from 'zod';

export const postCategories = ['Training', 'Nutrition', 'Gear Review', 'Recovery', 'Lifestyle', 'AI Ambassador'] as const;
export const postTagSchema = z.object({ kind: z.enum(['product', 'event', 'merchant', 'recap', 'reel', 'bg']), id: z.string().trim().min(1).max(100) });
export const cloudPostSchema = z.object({
  identity: z.string().trim().min(1).max(100).optional(),
  video: z.string().max(500).default(''),
  videoPoster: z.string().max(500).default(''),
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
/** The identity performing a social action: personal user ID or a managed identity key. */
export const actorSchema = z.string().trim().min(1).max(100);
export const commentSchema = z.object({ postId: z.string().uuid(), text: z.string().trim().min(1).max(500), identity: actorSchema });
export const followSchema = z.object({ key: z.string().trim().min(1).max(100), active: z.boolean(), identity: actorSchema }).refine(f => f.key !== f.identity, 'You cannot follow yourself.');
export const likeSchema = z.object({ postId: z.string().trim().min(1).max(100), active: z.boolean(), identity: actorSchema });
export const identityOnlySchema = z.object({ identity: actorSchema });

export function validatePostMediaPath(path: string, userId: string, kind: 'video' | 'audio') {
  return path.startsWith(`${userId}/posts/`) && !path.split('/').some(part => part === '..' || part === '.') && (kind === 'video' ? /\.(mp4|webm|mov)$/i : /\.(mp3|m4a|wav|ogg|webm)$/i).test(path);
}

/** AI Ambassador is reserved for Lin Yu; her posts also list there whatever topic she picked. */
export const AMBASSADOR_CATEGORY = 'AI Ambassador';
export const AMBASSADOR_ID = 'lin-yu';
/** Identities that act as AI Ambassadors; each is otherwise fully separate from the others. */
export const AMBASSADOR_IDS: readonly string[] = ['lin-yu', 'jia-xin'];
export const isAmbassador = (key: string | undefined) => !!key && AMBASSADOR_IDS.includes(key);
export const canPostInCategory = (category: string, authorKey: string) => category !== AMBASSADOR_CATEGORY || isAmbassador(authorKey);
export const listedInCategory = (post: { category?: string | undefined; memberId: string }, category: string) => category === 'All' || post.category === category || (category === AMBASSADOR_CATEGORY && isAmbassador(post.memberId));
