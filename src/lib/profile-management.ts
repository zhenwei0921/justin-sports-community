import { postCategories, postTagSchema } from './posts';
import { z } from 'zod';

export const profileKeySchema = z.string().min(1).max(100);
export const postManagementSchema = z.object({
  postId: z.string().min(1).max(100),
  action: z.enum(['edit', 'archive', 'restore', 'delete']),
  text: z.string().trim().max(1500).optional(),
  sport: z.string().trim().min(1).max(50).optional(),
  category: z.enum(postCategories).optional(),
  region: z.string().trim().max(80).optional(),
  /** Legacy order of existing photos, kept for compatibility with in-flight edit forms. */
  photoOrder: z.array(z.number().int().min(0).max(19)).max(20).optional(),
  /** Full edited layout: existing photos retain private paths; new/replaced photos carry an uploaded path. */
  photoItems: z.array(z.discriminatedUnion('source', [
    z.object({ source: z.literal('existing'), index: z.number().int().min(0).max(19) }).strict(),
    z.object({ source: z.literal('new'), path: z.string().min(1).max(500) }).strict(),
  ])).max(20).optional(),
  videoPoster: z.string().max(500).optional(),
  audio: z.string().max(500).optional(),
  audioName: z.string().max(200).optional(),
  /** Full replacement tag list (event link, background, quick tags). */
  tags: z.array(postTagSchema).max(10).optional(),
}).refine(data => data.action !== 'edit' || data.text !== undefined, 'Add a caption.')
  .refine(data => !data.photoOrder || new Set(data.photoOrder).size === data.photoOrder.length, 'Each photo can appear once.')
  .refine(data => !(data.photoOrder && data.photoItems), 'Use one photo layout.')
  .refine(data => {
    const existing = data.photoItems?.filter(item => item.source === 'existing').map(item => item.index) ?? [];
    return new Set(existing).size === existing.length;
  }, 'Each existing photo can appear once.');
/** Applies a validated photo order to stored paths; returns null when an index is out of range. */
export function reorderPhotos(paths: string[], order: number[]) { return order.every(i => i < paths.length) ? order.map(i => paths[i] as string) : null; }
/** Resolves the editor layout without ever trusting the browser with an existing private storage path. */
export function resolvePhotoItems(stored: string[], items: NonNullable<z.infer<typeof postManagementSchema>['photoItems']>) {
  const photos: string[] = [];
  for (const item of items) {
    if (item.source === 'new') { photos.push(item.path); continue; }
    const path = stored[item.index];
    if (!path) return null;
    photos.push(path);
  }
  return photos;
}
export const albumChangeSchema = z.object({
  profileKey: profileKeySchema, sourceKey: z.string().min(1).max(500),
  path: z.string().max(500).default(''), caption: z.string().trim().max(200, 'Keep captions under 200 characters.').optional(), hidden: z.boolean(),
});
export function validAlbumPath(path: string, owner: string) {
  return new RegExp(`^${owner}/albums/[0-9a-f-]{36}\\.jpg$`).test(path);
}
/** Post controls follow the identity in use: its own posts plus the pages that identity owns, never another identity's. */
export function canManagePost(authorKey: string, actor: string | undefined, pages: string[]) {
  return !!actor && (authorKey === actor || pages.includes(authorKey));
}
/** Stable album key for a photo: signed URLs change their token on every load, so ignore the query string. */
export function albumSourceKey(src: string) {
  return src.split('?')[0] ?? src;
}
export function applyAlbumChanges<T extends { sourceKey: string; caption: string }>(photos: T[], changes: { source_key: string; hidden: boolean; caption?: string }[]) {
  const byKey = new Map(changes.map(c => [albumSourceKey(c.source_key), c]));
  return photos.flatMap(photo => {
    const change = byKey.get(albumSourceKey(photo.sourceKey));
    if (change?.hidden) return [];
    return [change && change.caption !== undefined ? { ...photo, caption: change.caption } : photo];
  });
}