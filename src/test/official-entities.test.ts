import { describe, it, expect } from 'vitest';
import { officialClubs, officialAcademies, officialEvents } from '@/lib/catalog';

describe('JustIn Sports official entities', () => {
  it('lists the four official clubs', () => {
    expect(officialClubs.map(c => c.id).sort()).toEqual(['justin-badminton-club', 'justin-cycling-club', 'justin-fitness-club', 'justin-running-club']);
  });
  it('lists the two official academies', () => {
    expect(officialAcademies.map(a => a.id).sort()).toEqual(['justin-badminton-academy', 'kheow-bin-taekwondo-academy']);
  });
  it('excludes events hosted by non-official merchants', () => {
    expect(officialEvents.some(e => e.merchantId === 'jb-kickers-academy')).toBe(false);
    expect(officialEvents.length).toBe(7);
  });
});
