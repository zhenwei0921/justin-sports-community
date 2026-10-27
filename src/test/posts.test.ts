import { describe, expect, it } from 'vitest';
import { cloudPostSchema, validatePostPhotoPath, validatePostMediaPath, commentSchema } from '@/lib/posts';

const post = { text: '', sport: 'running', category: 'Lifestyle', region: 'Kuala Lumpur', photos: [], tags: [] };
describe('Shared member posts', () => {
  it('allows exactly 20 photos and rejects 21', () => {
    expect(cloudPostSchema.safeParse({ ...post, photos: Array(20).fill('owner/posts/photo.jpg') }).success).toBe(true);
    expect(cloudPostSchema.safeParse({ ...post, photos: Array(21).fill('owner/posts/photo.jpg') }).success).toBe(false);
  });
  it('only accepts the member’s own photo paths', () => {
    expect(validatePostPhotoPath('owner/posts/photo.jpg', 'owner')).toBe(true);
    expect(validatePostPhotoPath('other/posts/photo.jpg', 'owner')).toBe(false);
    expect(validatePostPhotoPath('owner/posts/../avatar.jpg', 'owner')).toBe(false);
  });
  it('allows video-only publishing but not empty posts', () => {
    expect(cloudPostSchema.safeParse({ ...post, video: 'owner/posts/clip.mp4' }).success).toBe(true);
    expect(cloudPostSchema.safeParse(post).success).toBe(false);
  });
  it('validates ownership for video and music', () => {
    expect(validatePostMediaPath('owner/posts/clip.mp4', 'owner', 'video')).toBe(true);
    expect(validatePostMediaPath('other/posts/clip.mp4', 'owner', 'video')).toBe(false);
    expect(validatePostMediaPath('owner/posts/song.mp3', 'owner', 'audio')).toBe(true);
    expect(validatePostMediaPath('owner/posts/song.mp3', 'owner', 'video')).toBe(false);
  });
  it('limits publishing identity to JustIn Sports and Lin Yu', () => {
    expect(cloudPostSchema.safeParse({ ...post, text: 'Club update', identity: 'justin-sports' }).success).toBe(true);
    expect(cloudPostSchema.safeParse({ ...post, text: 'Club update', identity: 'lin-yu' }).success).toBe(true);
    expect(cloudPostSchema.safeParse({ ...post, text: 'Club update', identity: 'another-member' }).success).toBe(false);
  });
  it('rejects empty comments', () => {
    expect(commentSchema.safeParse({ postId: '6c5e1b9b-7601-4082-bec9-384ea9fdbb57', text: ' ' }).success).toBe(false);
  });
});