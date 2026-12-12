import { describe, expect, it } from 'vitest';
import { postCover } from '@/components/community-post';

describe('postCover', () => {
  it('falls back to videoPoster for video-only posts', () => {
    expect(postCover({ videoPoster: 'poster.jpg' } as never)).toBe('poster.jpg');
  });
  it('prefers the first photo when present', () => {
    expect(postCover({ photos: ['a.jpg'], videoPoster: 'poster.jpg' } as never)).toBe('a.jpg');
  });
});
