import { describe, it, expect } from 'vitest';
import { arenaEvents, merchants, sports } from '@/lib/catalog';
import { findCity } from '@/lib/geo';
import { eventOnDate } from '@/lib/discovery';
import { linYuUploads } from '@/lib/lin-yu-uploads';

describe('Day 16 Part 2: Arena events', () => {
  it('has unique ids and 28 sample events', () => {
    expect(new Set(arenaEvents.map(e => e.id)).size).toBe(arenaEvents.length);
    expect(arenaEvents.length).toBe(28);
  });
  it('uses known sports, merchants and locations', () => {
    for (const e of arenaEvents) {
      expect(sports.some(s => s.id === e.sport), `${e.id} sport`).toBe(true);
      if (e.merchantId) expect(merchants.some(m => m.id === e.merchantId), `${e.id} merchant`).toBe(true);
      expect(findCity(e.region), `${e.id} region ${e.region}`).toBeTruthy();
      if (Number(e.id.slice(1)) >= 9) expect(e.merchantId, `${e.id} must link to a merchant page`).toBeTruthy();
    }
  });
  it('gives Activity and Tournament tabs enough to scroll', () => {
    expect(arenaEvents.filter(e => e.kind === 'activity').length).toBeGreaterThanOrEqual(10);
    expect(arenaEvents.filter(e => e.kind === 'tournament').length).toBeGreaterThanOrEqual(6);
  });
  it('covers badminton, taekwondo, running, cycling, fitness and pickleball across several regions', () => {
    const covered = new Set(arenaEvents.map(e => e.sport));
    for (const sport of ['badminton', 'taekwondo', 'running', 'cycling', 'fitness', 'pickleball']) expect(covered.has(sport)).toBe(true);
    expect(new Set(arenaEvents.map(e => findCity(e.region)?.id)).size).toBeGreaterThanOrEqual(5);
  });
  it('keeps prices in RM honest: events outside Malaysia are free', () => {
    for (const e of arenaEvents) if (findCity(e.region)?.country !== 'MY') expect(e.price, e.id).toBe(0);
  });
  it('one-off dates match exactly one calendar day; weekly slots match their weekdays', () => {
    const dated = arenaEvents.filter(e => /\d{4}/.test(e.date));
    expect(dated.length).toBeGreaterThanOrEqual(5);
    for (const e of dated) { const stamp = Date.parse(e.date); expect(Number.isFinite(stamp), e.id).toBe(true); expect(eventOnDate(e.date, new Date(stamp))).toBe(true); expect(eventOnDate(e.date, new Date(stamp + 86400000))).toBe(false); }
    expect(eventOnDate('Wed · 8pm', new Date(2026, 11, 9))).toBe(true);
    expect(eventOnDate('Wed · 8pm', new Date(2026, 11, 10))).toBe(false);
  });
});

describe('Day 16 Part 2: Lin Yu official album sync', () => {
  const post = (over: Partial<Parameters<typeof linYuUploads>[0][number]> = {}) => ({ memberId: 'lin-yu', cloud: true, text: 'Morning ride', photos: ['https://x/a.jpg', 'https://x/b.jpg'], ...over });
  it('adds photos from Lin Yu cloud posts and visible album uploads', () => {
    const result = linYuUploads([post()], [{ src: 'https://x/c.jpg', caption: 'Court day', hidden: false }]);
    expect(result.map(s => s.src)).toEqual(['https://x/a.jpg', 'https://x/b.jpg', 'https://x/c.jpg']);
    expect(result[2]?.caption).toBe('Court day');
  });
  it('ignores other members, example posts, archived posts and hidden or unsigned album items', () => {
    const result = linYuUploads(
      [post({ memberId: 'mei-chen' }), post({ cloud: false }), post({ archived: true })],
      [{ src: 'https://x/hidden.jpg', caption: '', hidden: true }, { src: '', caption: '', hidden: false }],
    );
    expect(result).toEqual([]);
  });
  it('falls back to the single post image and removes duplicates', () => {
    const result = linYuUploads([post({ photos: [], image: 'https://x/solo.jpg' }), post({ photos: ['https://x/solo.jpg'] })], []);
    expect(result.map(s => s.src)).toEqual(['https://x/solo.jpg']);
  });
  it('shortens long captions and fills a missing one', () => {
    const [long] = linYuUploads([post({ photos: ['https://x/l.jpg'], text: 'a'.repeat(200) })], []);
    expect(long?.caption.length).toBeLessThanOrEqual(80);
    const [blank] = linYuUploads([post({ photos: ['https://x/m.jpg'], text: '   ' })], []);
    expect(blank?.caption).toBe('Lin Yu');
  });
});
