import { describe, expect, it } from 'vitest';
import { matchesSession, setPrivacySchema } from '@/lib/profile-privacy';
import type { ArenaEvent } from '@/lib/catalog';

const ev = (id: string, kind: ArenaEvent['kind']): ArenaEvent => ({ id, title: id, kind, sport: 'running', region: 'Kuala Lumpur', date: '', place: '', price: 0, spots: 1, description: '' });
const events = [ev('a', 'activity'), ev('c', 'class'), ev('p', 'programme'), ev('t', 'tournament')];
const hosts = new Set(['t']);
const pick = (f: Parameters<typeof matchesSession>[1]) => events.filter(e => matchesSession(e, f, hosts)).map(e => e.id);

describe('Sessions filter', () => {
  it('All shows every session', () => expect(pick('all')).toEqual(['a', 'c', 'p', 't']));
  it('Host shows only sessions this profile hosts', () => expect(pick('host')).toEqual(['t']));
  it('Activity shows activities only', () => expect(pick('activity')).toEqual(['a']));
  it('Class includes coached programmes', () => expect(pick('class')).toEqual(['c', 'p']));
  it('Joined shows only events the profile registered for', () => expect(events.filter(e => matchesSession(e, 'joined', hosts, new Set(['c', 'a']))).map(e => e.id)).toEqual(['a', 'c']));
  it('Tournament shows tournaments only', () => expect(pick('tournament')).toEqual(['t']));
});

describe('List privacy levels', () => {
  it('accepts Everyone, Followers only and Only me', () => {
    for (const level of ['public', 'followers', 'private']) expect(setPrivacySchema.safeParse({ profileKey: 'x', list: 'followers', level }).success).toBe(true);
  });
  it('rejects unknown levels and lists', () => {
    expect(setPrivacySchema.safeParse({ profileKey: 'x', list: 'followers', level: 'friends' }).success).toBe(false);
    expect(setPrivacySchema.safeParse({ profileKey: 'x', list: 'posts', level: 'private' }).success).toBe(false);
  });
});
