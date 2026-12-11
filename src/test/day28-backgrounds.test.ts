import { describe, expect, it } from 'vitest';
import { autoTone, isPostBackground, postBackgrounds } from '@/lib/post-backgrounds';

describe('text post backgrounds', () => {
  it('offers the sport photo plus six colour washes', () => {
    expect(postBackgrounds.map(b => b.id)).toEqual(['photo', '0', '1', '2', '3', '4', '5']);
    expect(isPostBackground('photo')).toBe(true);
    expect(isPostBackground('nope')).toBe(false);
  });
  it('gives an old post the same wash every time', () => {
    expect(autoTone('fitness')).toBe(autoTone('fitness'));
    expect(['0', '1', '2', '3', '4', '5']).toContain(autoTone('yoga'));
  });
});
