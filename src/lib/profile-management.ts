import { z } from 'zod';

export const profileKeySchema = z.string().min(1).max(100);
export const postManagementSchema = z.object({
  postId: z.string().min(1).max(100),
  action: z.enum(['edit', 'archive', 'restore', 'delete']),
  text: z.string().trim().max(1500).optional(),
}).refine(data => data.action !== 'edit' || data.text !== undefined, 'Add a caption.');
export const albumChangeSchema = z.object({
  profileKey: profileKeySchema, sourceKey: z.string().min(1).max(500),
  path: z.string().max(500).default(''), caption: z.string().max(200).default(''), hidden: z.boolean(),
});
export function validAlbumPath(path: string, owner: string) {
  return new RegExp(`^${owner}/albums/[0-9a-f-]{36}\\.jpg$`).test(path);
}
export function canManagePost(authorKey: string, userId: string | undefined, identities: string[]) {
  return !!userId && (authorKey === userId || identities.includes(authorKey));
}
export function applyAlbumChanges<T extends { sourceKey: string }>(photos: T[], changes: { source_key: string; hidden: boolean }[]) {
  const hidden = new Set(changes.filter(c => c.hidden).map(c => c.source_key));
  return photos.filter(photo => !hidden.has(photo.sourceKey));
}