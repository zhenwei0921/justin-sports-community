import { describe, expect, it } from 'vitest';
import { activityTypesFor, cancellationLocked, detailFieldsFor, endFromDuration, filledSportDetails, needsApproval, repeatDates } from '@/lib/event-options';
import { hostedEventSchema } from '@/lib/phase-two';

const base = { title: 'Sunday run', host: 'Host', kind: 'activity', sport: 'running', region: 'Kuala Lumpur', date: '2026-12-20T07:00', place: 'Lake', spots: 10, price: 0 };
import { launchSports, sportDetailFields } from '@/lib/event-options';
import { sports } from '@/lib/catalog';
describe('event options', () => {
  it('covers every sport with activity types and sport details', () => {
    for (const id of launchSports) { expect(activityTypesFor(id, 'activity').length, id).toBeGreaterThan(2); expect(sportDetailFields[id]?.length, id).toBeGreaterThan(2); }
    for (const id of ['tennis', 'golf', 'yoga', 'football', 'dance']) expect(sports.some(s => s.id === id), id).toBe(true);
  });
  it('offers activity types only for activity events of the six sports', () => {
    expect(activityTypesFor('taekwondo', 'activity').map(a => a.id)).toContain('poomsae');
    expect(activityTypesFor('running', 'tournament')).toEqual([]);
    expect(activityTypesFor('tennis', 'activity').map(a => a.id)).toContain('rally-drills');
    expect(activityTypesFor('unknown-sport', 'activity')).toEqual([]);
  });
  it('gives each sport its own detail fields', () => {
    expect(detailFieldsFor('badminton').map(f => f.key)).toEqual(['courts', 'ballBrand', 'bringGear']);
    expect(detailFieldsFor('cycling').map(f => f.key)).toContain('bikeType');
  });
  it('shows only the sport details the host filled in', () => {
    expect(filledSportDetails('badminton', { courts: '3', ballBrand: ' ' }, false)).toEqual([{ label: 'Number of courts', value: '3' }]);
  });
  it('computes the end time from the duration and the repeat dates', () => {
    expect(endFromDuration('2026-12-20T23:00', 120)).toBe('2026-12-21T01:00');
    expect(endFromDuration('2026-12-20T23:00', undefined)).toBe('');
    expect(repeatDates('2026-12-20T07:00', '2')).toEqual(['2026-12-27T07:00', '2027-01-03T07:00']);
    expect(repeatDates('2026-12-20T07:00', 'ongoing')).toHaveLength(8);
    expect(repeatDates('2026-12-20T07:00', 'none')).toEqual([]);
  });
  it('freezes cancellation inside the window', () => {
    const start = Date.parse('2026-12-20T00:00:00Z');
    expect(cancellationLocked(start, start - 3 * 3_600_000, 4)).toBe(true);
    expect(cancellationLocked(start, start - 5 * 3_600_000, 4)).toBe(false);
    expect(cancellationLocked(start, start - 1000, 0)).toBe(false);
  });
  it('keeps events saved before these options valid', () => {
    const r = hostedEventSchema.safeParse({ ...base, description: 'Old event' });
    expect(r.success).toBe(true);
    expect(needsApproval(r.success ? r.data : {})).toBe(false);
  });
  it('allows an empty description and rejects an unknown session type', () => {
    expect(hostedEventSchema.safeParse(base).success).toBe(true);
    expect(hostedEventSchema.safeParse({ ...base, sessionType: 'party' }).success).toBe(false);
    expect(needsApproval({ autoApprove: false })).toBe(true);
  });
});
