import { describe, expect, it } from 'vitest';
import { academyAgeRange, academyPrograms, clubs } from '../lib/clubs';
describe('Academy requirements', () => {
 it('serves children and teenagers aged 5–18', () => {
  expect(academyAgeRange).toEqual({ min: 5, max: 18 });
 });
 it('offers the four requested training programmes', () => {
  expect(academyPrograms).toEqual(['Basic', 'Poomsae', 'Kyorugi', 'Fitness']);
  expect(clubs.find(c => c.id === 'taekwondo')?.programs.map(p => p.name)).toEqual(academyPrograms);
 });
 it('uses the requested academy name', () => {
  expect(clubs.find(c => c.id === 'taekwondo')?.fullName).toBe('Kheow Bin Taekwondo Academy');
 });
});