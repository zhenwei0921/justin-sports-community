import { describe, it, expect } from 'vitest';
import { applyAlbumChanges, validAlbumPath, canManagePost, postManagementSchema } from '@/lib/profile-management';
describe('Profile management rules', () => {
  it('removes album photos without changing source posts', () => {
    const post = { photos: ['existing.jpg'] };
    const album = applyAlbumChanges(post.photos.map(sourceKey => ({ sourceKey })), [{ source_key: 'existing.jpg', hidden: true }]);
    expect(album).toEqual([]); expect(post.photos).toEqual(['existing.jpg']);
  });
  it('album uploads cannot reuse post uploads or another owner’s path', () => {
    expect(validAlbumPath('owner/albums/6c5e1b9b-7601-4082-bec9-384ea9fdbb57.jpg', 'owner')).toBe(true);
    expect(validAlbumPath('owner/posts/6c5e1b9b-7601-4082-bec9-384ea9fdbb57.jpg', 'owner')).toBe(false);
    expect(validAlbumPath('other/albums/6c5e1b9b-7601-4082-bec9-384ea9fdbb57.jpg', 'owner')).toBe(false);
  });
  it('post controls are only available for owned personal or managed identities', () => {
    expect(canManagePost('lin-yu', 'owner', ['lin-yu'])).toBe(true);
    expect(canManagePost('lin-yu', 'other', [])).toBe(false);
    expect(canManagePost('owner', 'owner', [])).toBe(true);
  });
  it('supports archive and restore as separate explicit actions', () => {
    expect(postManagementSchema.parse({ postId: 's1', action: 'archive' }).action).toBe('archive');
    expect(postManagementSchema.parse({ postId: 's1', action: 'restore' }).action).toBe('restore');
    expect(postManagementSchema.safeParse({ postId: 's1', action: 'publish' }).success).toBe(false);
  });
  it('requires a caption value for edits', () => {
    expect(postManagementSchema.safeParse({ postId: 's1', action: 'edit' }).success).toBe(false);
    expect(postManagementSchema.safeParse({ postId: 's1', action: 'edit', text: 'Updated caption' }).success).toBe(true);
  });
});