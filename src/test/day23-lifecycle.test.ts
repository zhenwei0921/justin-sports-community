import { describe, it, expect } from 'vitest';
import { eventEnd, eventLifecycle, eventPhase, eventStart } from '@/lib/club-schedule';
import { hostedEventSchema } from '@/lib/phase-two';

const T = (s: string) => Date.parse(s);
const base = { title: 'Run', host: 'Club', kind: 'activity', sport: 'running', region: 'Kuala Lumpur', date: '2026-12-10T19:00', place: 'Park', spots: 10, price: 0, description: 'Easy run' };

describe('Day 23: event times are UTC+8 wall-clock', () => {
  it('reads a zone-less time as UTC+8 on any server', () => { expect(eventStart('2026-12-10T19:00')).toBe(T('2026-12-10T11:00:00Z')); });
  it('keeps an explicit zone as given', () => { expect(eventStart('2026-12-10T19:00:00Z')).toBe(T('2026-12-10T19:00:00Z')); });
  it('has no start for weekly sessions', () => { expect(eventStart('Sat · 7am')).toBeNull(); expect(eventEnd('Sat · 7am')).toBeNull(); });
});
describe('Day 23: Ongoing / Past', () => {
  it('ends at 23:59 local time when no end time is set', () => {
    expect(eventEnd('2026-12-10T19:00')).toBe(T('2026-12-10T15:59:59.999Z'));
    expect(eventLifecycle('2026-12-10T19:00', T('2026-12-10T15:59:00Z'))).toBe('ongoing');
    expect(eventLifecycle('2026-12-10T19:00', T('2026-12-10T16:00:01Z'))).toBe('past');
  });
  it('uses a custom end time, even across midnight', () => {
    expect(eventEnd('2026-12-10T19:00', '2026-12-11T02:00')).toBe(T('2026-12-10T18:00:00Z'));
    expect(eventLifecycle('2026-12-10T19:00', T('2026-12-10T17:00:00Z'), '2026-12-11T02:00')).toBe('ongoing');
    expect(eventLifecycle('2026-12-10T19:00', T('2026-12-10T18:30:00Z'), '2026-12-11T02:00')).toBe('past');
  });
  it('ignores an end time that is not after the start', () => { expect(eventEnd('2026-12-10T19:00', '2026-12-10T18:00')).toBe(T('2026-12-10T15:59:59.999Z')); });
  it('future events and weekly sessions are always Ongoing', () => {
    expect(eventLifecycle('2026-12-20T09:00', T('2026-12-10T00:00:00Z'))).toBe('ongoing');
    expect(eventLifecycle('Mon & Wed · 5pm', T('2030-01-01T00:00:00Z'))).toBe('ongoing');
    expect(eventPhase('2026-12-10T19:00', T('2026-12-10T12:00:00Z'))).toBe('live');
  });
});
describe('Day 23: end time in the event form', () => {
  it('accepts a later end time and treats an empty field as unset', () => {
    expect(hostedEventSchema.parse({ ...base, endsAt: '2026-12-10T21:00' }).endsAt).toBe('2026-12-10T21:00');
    expect(hostedEventSchema.parse({ ...base, endsAt: '' }).endsAt).toBeUndefined();
  });
  it('rejects an end time before the start', () => { expect(hostedEventSchema.safeParse({ ...base, endsAt: '2026-12-10T18:00' }).success).toBe(false); });
});

import { recapEventId, recapPhotos } from '@/lib/event-recap';
import { postTagSchema } from '@/lib/posts';
import type { Post } from '@/lib/members';
const post = (id: string, over: Partial<Post> = {}): Post => ({ id, memberId: 'm', sport: 'running', text: id, time: '', likes: 0, ...over } as Post);

describe('Day 23: explicit event recaps', () => {
  it('accepts a recap tag', () => { expect(postTagSchema.safeParse({ kind: 'recap', id: 'hosted-abc' }).success).toBe(true); });
  it('only tagged posts count; date and event proximity never matter', () => {
    const posts = [
      post('a', { photos: ['a1.jpg', 'a2.jpg'], tags: [{ kind: 'recap', id: 'e1' }], createdAt: 2 }),
      post('b', { photos: ['b1.jpg'], tags: [{ kind: 'event', id: 'e1' }], createdAt: 3 }),
      post('c', { photos: ['c1.jpg'], createdAt: 4 }),
      post('d', { image: 'd1.jpg', tags: [{ kind: 'recap', id: 'e2' }], createdAt: 5 }),
      post('e', { photos: ['e1.jpg'], tags: [{ kind: 'recap', id: 'e1' }], archived: true, createdAt: 6 }),
    ];
    expect(recapEventId(posts[1]!)).toBeUndefined();
    expect(recapPhotos(posts, 'e1').map(p => p.src)).toEqual(['a1.jpg', 'a2.jpg']);
    expect(recapPhotos(posts, 'e2').map(p => p.src)).toEqual(['d1.jpg']);
    expect(recapPhotos(posts).map(p => p.src)).toEqual(['d1.jpg', 'a1.jpg', 'a2.jpg']);
  });
});
