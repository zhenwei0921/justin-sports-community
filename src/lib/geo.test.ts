import { describe, expect, it } from 'vitest';
import { findCity, geoCountries, locationLabel, matchesLocation, searchGeo } from '@/lib/geo';

describe('global location dictionary', () => {
  it('covers regions beyond Malaysia', () => {
    for (const code of ['MY', 'SG', 'TW', 'AU', 'GB', 'US', 'CA']) expect(geoCountries.some(k => k.code === code)).toBe(true);
  });
  it('maps existing Malaysian region names onto cities', () => {
    expect(findCity('Selangor')?.id).toBe('my-selangor');
    expect(findCity('Kuala Lumpur')?.country).toBe('MY');
  });
  it('filters by city or whole country', () => {
    expect(matchesLocation('Penang', 'my-penang')).toBe(true);
    expect(matchesLocation('Penang', 'my-kl')).toBe(false);
    expect(matchesLocation('Johor', 'country:MY')).toBe(true);
    expect(matchesLocation('Johor', 'country:SG')).toBe(false);
    expect(matchesLocation('Johor', '')).toBe(true);
  });
  it('matches unlisted free-text places only exactly', () => {
    expect(matchesLocation('Reykjavik', 'Reykjavik')).toBe(true);
    expect(matchesLocation('Reykjavik', 'country:MY')).toBe(false);
  });
  it('searches aliases and Chinese names', () => {
    expect(searchGeo('PJ').map(x => x.id)).toContain('my-selangor');
    expect(searchGeo('Sing').every(x => x.country === 'SG')).toBe(true);
    expect(searchGeo('悉尼').map(x => x.id)).toEqual(['au-sydney']);
  });
  it('labels selections in both languages', () => {
    expect(locationLabel('au-sydney')).toBe('Sydney, Australia');
    expect(locationLabel('country:SG', true)).toBe('新加坡');
  });
});
import { toMapPins, mapView } from './geo';
describe('map pins', () => {
  it('places legacy regions on city coordinates and skips unknown places', () => {
    const pins = toMapPins([{ id: 'a', region: 'Penang', title: 'A', subtitle: '', kind: 'place' }, { id: 'b', region: 'Atlantis', title: 'B', subtitle: '', kind: 'event' }]);
    expect(pins.map(p => p.key)).toEqual(['a']);
  });
  it('zooms to a city and to a country', () => {
    expect(mapView('my-kl').zoom).toBe(11);
    expect(mapView('country:SG').zoom).toBe(6);
  });
});
