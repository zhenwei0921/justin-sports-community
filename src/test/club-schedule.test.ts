import { describe, expect, it } from 'vitest';
import { dayStrip, daysUntil, eventPhase, groupByMonth } from '@/lib/club-schedule';

const now = new Date(2026, 11, 5, 18, 0).getTime();
const at = (d: number, h: number, month = 11) => new Date(2026, month, d, h, 0).toISOString();

describe('club timetable rules', () => {
  it('sorts events into upcoming, happening now, past and regular sessions', () => {
    // Event phases follow the site's UTC+8 day, so the times are written with that offset instead of the machine's zone.
    const z = (d: number, h: number) => `2026-12-${String(d).padStart(2, '0')}T${String(h).padStart(2, '0')}:00:00+08:00`;
    const zNow = Date.parse(z(5, 18));
    expect(eventPhase(z(6, 20), zNow)).toBe('upcoming');
    expect(eventPhase(z(5, 16), zNow)).toBe('live');
    expect(eventPhase(z(5, 14), zNow)).toBe('live');
    expect(eventPhase(z(4, 20), zNow)).toBe('past');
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
  it('groups photos by month, newest first', () => {
    const groups = groupByMonth([{ date: at(2, 9, 10) }, { date: at(4, 9) }, { date: at(1, 9) }]);
    expect(groups.map(g => g.month)).toEqual(['2026-12', '2026-11']);
    expect(groups[0]?.items).toHaveLength(2);
  });
});
