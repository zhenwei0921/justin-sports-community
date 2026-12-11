import { describe, it, expect } from 'vitest';
import { reelFeed } from '@/lib/reels';
import { clampTrim, needsTrim, MAX_REEL_SECONDS } from '@/lib/reel-edit';
import { matchesLocation } from '@/lib/geo';
import type { Post } from '@/lib/members';

const p = (id: string, over: Partial<Post> = {}): Post => ({ id, memberId: 'm', sport: 'running', text: '', time: '', likes: 0, video: 'v.mp4', tags: [{ kind: 'reel', id: 'reel' }], region: 'Kuala Lumpur', ...over } as Post);
const base = { city: '', followed: [] as string[], near: matchesLocation };

describe('Reels feed', () => {
  it('keeps only non-archived video posts and puts the opened one first', () => {
    const out = reelFeed([p('a', { likes: 9 }), p('b'), p('c', { video: '' }), p('d', { archived: true })], { ...base, mode: 'foryou', openId: 'b' });
    expect(out.map(x => x.id)).toEqual(['b', 'a']);
  });
  it('For you ranks followed authors above popular ones', () => {
    const out = reelFeed([p('a', { likes: 50 }), p('b', { memberId: 'f' })], { ...base, mode: 'foryou', openId: '', followed: ['f'] });
    expect(out[0]?.id).toBe('b');
  });
  it('Nearby filters by the chosen city and shows all when none is chosen', () => {
    const posts = [p('kl'), p('pg', { region: 'Penang' })];
    expect(reelFeed(posts, { ...base, mode: 'nearby', openId: '', city: 'my-kl' }).map(x => x.id)).toEqual(['kl']);
    expect(reelFeed(posts, { ...base, mode: 'nearby', openId: '' }).length).toBe(2);
  });
});
describe('Reel trimming', () => {
  it('clamps ranges to the clip and the 90s limit', () => {
    expect(clampTrim(-5, 3, 20)).toEqual({ start: 0, end: 3 });
    expect(clampTrim(19.5, 25, 20)).toEqual({ start: 19, end: 20 });
    const r = clampTrim(0, 300, 300); expect(r.end - r.start).toBe(MAX_REEL_SECONDS);
  });
  it('needs a trim only when the range is shorter than the clip', () => {
    expect(needsTrim(0, 20, 20)).toBe(false);
    expect(needsTrim(0.02, 19.99, 20)).toBe(false);
    expect(needsTrim(2, 20, 20)).toBe(true);
    expect(needsTrim(0, 10, 20)).toBe(true);
  });
});
