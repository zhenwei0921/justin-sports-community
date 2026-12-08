import { describe, it, expect } from 'vitest';
import { clubLevels, levelLabels, levelIcons, clubLevelMap } from '@/lib/club-presentation';

describe('Day 17 Part 2: level badges', () => {
  it('has an icon and both-language label for every level', () => {
    for (const l of clubLevels) { expect(levelIcons[l], l).toBeTruthy(); expect(levelLabels[l]).toHaveLength(2); }
    expect(Object.keys(levelIcons).sort()).toEqual([...clubLevels].sort());
  });
  it('builds a club → level map and ignores invalid rows', () => {
    expect(clubLevelMap([{ club_id: 'a', level: 'advanced' }, { club_id: 'b', level: 'nope' }, { club_id: 3, level: 'all' }])).toEqual({ a: 'advanced' });
  });
});
