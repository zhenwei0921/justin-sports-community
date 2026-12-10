import { describe, expect, it } from 'vitest';
import { sports } from '@/lib/catalog';
import { canPostInCategory } from '@/lib/posts';

describe('Day 21 sports and ambassador rules', () => {
  it('offers the full sports catalogue, not only the five clubs', () => {
    expect(sports.length).toBeGreaterThanOrEqual(25);
    expect(sports.some(s => s.id === 'running')).toBe(true);
  });
  it('keeps AI Ambassador away from everyone except ambassadors', () => {
    for (const id of ['zhen-wei', 'justin-sports', 'some-user-uuid']) expect(canPostInCategory('AI Ambassador', id)).toBe(false);
    for (const id of ['lin-yu', 'jia-xin']) expect(canPostInCategory('AI Ambassador', id)).toBe(true);
    expect(canPostInCategory('Training', 'zhen-wei')).toBe(true);
  });
});

import { matchesLocation } from '@/lib/geo';
describe('Region filter by name or id', () => {
  it('treats a state name and its city id as the same place', () => {
    expect(matchesLocation('Selangor', 'Selangor')).toBe(true);
    expect(matchesLocation('Selangor', 'my-selangor')).toBe(true);
    expect(matchesLocation('Penang', 'Selangor')).toBe(false);
    expect(matchesLocation('Kuala Lumpur', 'country:MY')).toBe(true);
  });
});
