import { describe, expect, it } from 'vitest';
import { fallbackRecommendations, sanitizeRecommendations } from '@/lib/recommendations';

describe('activity recommendations', () => {
  it('drops events the AI invented and duplicates', () => {
    const out = sanitizeRecommendations({ picks: [{ eventId: 'e2', reason: 'ok' }, { eventId: 'fake', reason: 'x' }, { eventId: 'e2', reason: 'again' }] });
    expect(out.map(p => p.eventId)).toEqual(['e2']);
  });
  it('returns at most 4 picks', () => {
    const picks = ['e1', 'e2', 'e3', 'e4', 'e5', 'e6'].map(eventId => ({ eventId, reason: 'r' }));
    expect(sanitizeRecommendations({ picks })).toHaveLength(4);
  });
  it('fallback puts matching sport first', () => {
    expect(fallbackRecommendations({ sports: ['cycling'], skills: {}, location: '', availability: '' })[0]?.eventId).toBe('e5');
  });
});

import { eventsForTab, recommendPlaces } from '@/lib/recommendations';
describe('tab-aware recommendations', () => {
  it('only offers events of the current tab', () => {
    expect(eventsForTab('class').every(e => e.kind === 'class')).toBe(true);
  });
  it('recommends clubs by saved sport', () => {
    const out = recommendPlaces({ sports: ['badminton'], skills: {}, location: '', availability: '' }, 'club');
    expect(out[0]?.merchantId).toBe('justin-badminton-club');
  });
});
