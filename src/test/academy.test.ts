import { describe, expect, it } from 'vitest';
import { academyAgeRange, academyPrograms, clubs, taekwondoTenets } from '../lib/clubs';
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
 it('scrolls the five Taekwondo tenets instead of an academy name', () => {
  expect(taekwondoTenets.map(t => t.en)).toEqual(['COURTESY', 'INTEGRITY', 'PERSEVERANCE', 'SELF-CONTROL', 'INDOMITABLE SPIRIT']);
  expect(taekwondoTenets.some(t => /kheow/i.test(`${t.en} ${t.ko}`))).toBe(false);
 });
});
describe('Taekwondo tenets', () => {
 it('gives every tenet a Korean name and a meaning for the tenets page', () => {
  expect(taekwondoTenets.every(t => t.hangul.length > 1 && t.meaning.length > 20)).toBe(true);
 });
});
