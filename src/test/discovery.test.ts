import { describe, expect, it } from 'vitest';
import { addRecentSearch, eventOnDate, matchesQuery, needsSportSurvey, sportSurveySchema } from '@/lib/discovery';

describe('Arena calendar', () => {
  const sat = new Date(2026, 11, 12); const mon = new Date(2026, 11, 14);
  it('matches an exact date only on that day', () => {
    expect(eventOnDate('2026-12-12T09:00', sat)).toBe(true);
    expect(eventOnDate('2026-12-12T09:00', mon)).toBe(false);
  });
  it('matches weekly slots by the weekday they name', () => {
    expect(eventOnDate('Sat · 6:30am', sat)).toBe(true);
    expect(eventOnDate('Mon & Wed · 5pm', mon)).toBe(true);
    expect(eventOnDate('Mon & Wed · 5pm', sat)).toBe(false);
  });
  it('does not guess a day for text with no date', () => expect(eventOnDate('Daily 9am – 10pm', sat)).toBe(false));
});
describe('search', () => {
  it('needs every word and ignores # and spacing', () => {
    expect(matchesQuery('#SmashCrew', 'Smash Crew PJ')).toBe(true);
    expect(matchesQuery('penang badminton', 'Penang Shuttlers', 'badminton')).toBe(true);
    expect(matchesQuery('penang cycling', 'Penang Shuttlers', 'badminton')).toBe(false);
    expect(matchesQuery('  ', 'anything')).toBe(false);
  });
  it('keeps recent searches newest first without duplicates', () => expect(addRecentSearch(['run', 'Lin Yu'], 'lin yu')).toEqual(['lin yu', 'run']));
});
describe('sport survey', () => {
  it('shows to signed-in personal accounts that have not answered', () => {
    expect(needsSportSurvey({ signedIn: true, identity: '', answeredAt: null, skipped: false })).toBe(true);
    expect(needsSportSurvey({ signedIn: true, identity: '', answeredAt: '2026-12-06', skipped: false })).toBe(false);
    expect(needsSportSurvey({ signedIn: true, identity: 'justin-sports', answeredAt: null, skipped: false })).toBe(false);
    expect(needsSportSurvey({ signedIn: true, identity: '', answeredAt: null, skipped: true })).toBe(false);
    expect(needsSportSurvey({ signedIn: true, identity: '', answeredAt: null, skipped: false, dismissed: true })).toBe(false);
    expect(needsSportSurvey({ signedIn: false, identity: '', answeredAt: null, skipped: false })).toBe(false);
  });
  it('needs at least one sport', () => expect(sportSurveySchema.safeParse({ sports: [], skills: {}, location: '' }).success).toBe(false));
});
