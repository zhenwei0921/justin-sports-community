import { z } from 'zod';

export const profileKeySchema = z.string().min(1).max(100);
export const postManagementSchema = z.object({
  postId: z.string().min(1).max(100),
  action: z.enum(['edit', 'archive', 'restore', 'delete']),
  text: z.string().trim().max(1500).optional(),
}).refine(data => data.action !== 'edit' || data.text !== undefined, 'Add a caption.');
export const albumChangeSchema = z.object({
  profileKey: profileKeySchema, sourceKey: z.string().min(1).max(500),
  path: z.string().max(500).default(''), caption: z.string().trim().max(200, 'Keep captions under 200 characters.').optional(), hidden: z.boolean(),
});
export function validAlbumPath(path: string, owner: string) {
  return new RegExp(`^${owner}/albums/[0-9a-f-]{36}\\.jpg$`).test(path);
}
export function canManagePost(authorKey: string, userId: string | undefined, identities: string[]) {
  return !!userId && (authorKey === userId || identities.includes(authorKey));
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
    return [change?.caption ? { ...photo, caption: change.caption } : photo];
  });
}