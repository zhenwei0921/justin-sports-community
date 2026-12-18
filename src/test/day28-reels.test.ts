import { describe, expect, it } from 'vitest';
import { LEGACY_REEL_IDS, isReel, reelFeed, reelSeekTime, reelSpeedLocked, reelTime } from '@/lib/reels';
import { sports } from '@/lib/catalog';
import type { Post } from '@/lib/members';

const base = { memberId: 'm1', sport: 'running', text: '', time: '', likes: 0 } as const;
const post = (o: Partial<Post> & { id: string }) => ({ ...base, ...o }) as Post;
const posts = [
  post({ id: 'normal', video: 'v.mp4' }),
  post({ id: 'tagged', video: 'v.mp4', tags: [{ kind: 'reel', id: 'reel' }], memberId: 'm1', likes: 3 }),
  post({ id: 'other', video: 'v.mp4', tags: [{ kind: 'reel', id: 'reel' }], memberId: 'm2', likes: 9 }),
  post({ id: 'photo', tags: [{ kind: 'reel', id: 'reel' }] }),
  post({ id: LEGACY_REEL_IDS[0] ?? 'legacy', video: 'v.mp4', memberId: 'm3' }),
];
const near = () => true;
describe('Day 28 reels', () => {
  it('counts only tagged or legacy videos as reels', () => {
    expect(posts.filter(isReel).map(p => p.id).sort()).toEqual([LEGACY_REEL_IDS[0], 'other', 'tagged'].sort());
  });
  it('keeps normal videos out of the reels feed', () => {
    const ids = reelFeed(posts, { mode: 'foryou', openId: '', city: '', followed: [], near }).map(p => p.id);
    expect(ids).not.toContain('normal');
    expect(ids).not.toContain('photo');
  });
  it('plays only one author when opened from a profile', () => {
    expect(reelFeed(posts, { mode: 'foryou', openId: 'tagged', city: '', followed: [], near, author: 'm1' }).map(p => p.id)).toEqual(['tagged']);
  });
  it('gives every added sport a real cover photo', () => {
    const missing = sports.filter(s => !s.image).map(s => s.id);
    expect(missing).toEqual([]);
  });
});

describe('Reels player controls', () => {
  it('seeks within the video duration', () => { expect(reelSeekTime(.5, 40)).toBe(20); expect(reelSeekTime(-1, 40)).toBe(0); expect(reelSeekTime(2, 40)).toBe(40); expect(reelSeekTime(.5, Infinity)).toBe(0); });
  it('shows precise minute and second bubbles', () => { expect(reelTime(14.9)).toBe('00:14'); expect(reelTime(125)).toBe('02:05'); expect(reelTime(NaN)).toBe('00:00'); });
  it('locks 2x only after a 30px upward move', () => { expect(reelSpeedLocked(100, 70)).toBe(true); expect(reelSpeedLocked(100, 71)).toBe(false); expect(reelSpeedLocked(100, 130)).toBe(false); });
});
