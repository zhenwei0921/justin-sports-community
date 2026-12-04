import { describe, expect, it } from 'vitest';
import { dayStrip, daysUntil, eventForPhoto, eventPhase, groupByMonth } from '@/lib/club-schedule';

const now = new Date(2026, 11, 5, 18, 0).getTime();
const at = (d: number, h: number, month = 11) => new Date(2026, month, d, h, 0).toISOString();

describe('club timetable rules', () => {
  it('sorts events into upcoming, happening now, past and regular sessions', () => {
    expect(eventPhase(at(6, 20), now)).toBe('upcoming');
    expect(eventPhase(at(5, 16), now)).toBe('live');
    expect(eventPhase(at(5, 14), now)).toBe('past');
    expect(eventPhase('Sat · 6:30am', now)).toBe('regular');
  });
  it('counts calendar days for the countdown label', () => {
    expect(daysUntil(at(5, 20), now)).toBe(0);
    expect(daysUntil(at(6, 8), now)).toBe(1);
    expect(daysUntil(at(8, 20), now)).toBe(3);
    expect(daysUntil(at(5, 10), now)).toBeNull();
    expect(daysUntil('Fri · 8pm', now)).toBeNull();
  });
  it('starts the calendar strip today', () => {
    const strip = dayStrip(now, 7);
    expect(strip).toHaveLength(7);
    expect(strip[0]?.key).toBe('2026-12-05');
    expect(strip[6]?.key).toBe('2026-12-11');
  });
});

describe('club library rules', () => {
  const events = [{ id: 'a', date: at(1, 20) }, { id: 'b', date: at(3, 20) }, { id: 'c', date: 'Sat · 6:30am' }];
  it('links a photo to the latest event that started within three days before it', () => {
    expect(eventForPhoto(at(2, 9), events)?.id).toBe('a');
    expect(eventForPhoto(at(4, 9), events)?.id).toBe('b');
    expect(eventForPhoto(at(1, 9), events)).toBeUndefined();
    expect(eventForPhoto(at(20, 9), events)).toBeUndefined();
  });
  it('groups photos by month, newest first', () => {
    const groups = groupByMonth([{ date: at(2, 9, 10) }, { date: at(4, 9) }, { date: at(1, 9) }]);
    expect(groups.map(g => g.month)).toEqual(['2026-12', '2026-11']);
    expect(groups[0]?.items).toHaveLength(2);
  });
});
