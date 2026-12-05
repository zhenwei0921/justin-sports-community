import { describe, it, expect } from 'vitest';
import { applyAlbumChanges, validAlbumPath, canManagePost, postManagementSchema, albumChangeSchema, albumSourceKey } from '@/lib/profile-management';
describe('Profile management rules', () => {
  it('removes album photos without changing source posts', () => {
    const post = { photos: ['existing.jpg'] };
    const album = applyAlbumChanges(post.photos.map(sourceKey => ({ sourceKey, caption: '' })), [{ source_key: 'existing.jpg', hidden: true }]);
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
    expect(canManagePost('kheow-bin', 'justin-sports', ['kheow-bin'])).toBe(true);
    expect(canManagePost('kheow-bin', 'owner', [])).toBe(false);
    expect(canManagePost('kheow-bin', 'lin-yu', [])).toBe(false);
    expect(canManagePost('owner', 'justin-sports', ['kheow-bin'])).toBe(false);
    expect(canManagePost('owner-club', 'justin-sports', ['kheow-bin'])).toBe(false);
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
describe('album captions', () => {
  it('shows a saved caption on the matching album photo only', () => {
    const album = applyAlbumChanges([{ sourceKey: 'a.jpg', caption: 'Old' }, { sourceKey: 'b.jpg', caption: 'Keep' }], [{ source_key: 'a.jpg', hidden: false, caption: 'Race day' }]);
    expect(album.map(p => p.caption)).toEqual(['Race day', 'Keep']);
  });
  it('matches photos even when the signed link token changes', () => {
    expect(albumSourceKey('https://x.test/sign/member-media/u/p.jpg?token=abc')).toBe('https://x.test/sign/member-media/u/p.jpg');
    const album = applyAlbumChanges([{ sourceKey: albumSourceKey('https://x.test/p.jpg?token=new'), caption: '' }], [{ source_key: 'https://x.test/p.jpg?token=old', hidden: true }]);
    expect(album).toHaveLength(0);
  });
  it('limits captions to 200 characters', () => {
    expect(albumChangeSchema.safeParse({ profileKey: 'me', sourceKey: 'a.jpg', hidden: false, caption: 'x'.repeat(200) }).success).toBe(true);
    expect(albumChangeSchema.safeParse({ profileKey: 'me', sourceKey: 'a.jpg', hidden: false, caption: 'x'.repeat(201) }).success).toBe(false);
  });
});
