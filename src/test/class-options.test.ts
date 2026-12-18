import { describe, expect, it } from 'vitest';
import { sports } from '@/lib/catalog';
import { classFocus, classGearFor, classSchema, classSpotsLabel, tagText } from '@/lib/class-options';

describe('class options', () => {
  it('has teaching-focus tags and gear for every sport', () => {
    for (const s of sports) { expect(classFocus[s.id]?.length, s.id).toBeGreaterThan(0); expect(classGearFor(s.id).bring.length).toBeGreaterThan(0); }
  });
  it('validates class info and labels tags in both languages', () => {
    expect(classSchema.safeParse({ classType: 'group', pay: 'dropin' }).success).toBe(true);
    expect(classSchema.safeParse({ classType: 'nope', pay: 'dropin' }).success).toBe(false);
    expect(tagText(classFocus['taekwondo']!, 'Poomsae', true)).toBe('品势套路');
    expect(tagText(classFocus['taekwondo']!, 'My own drill', true)).toBe('My own drill');
    expect(classSpotsLabel(8, 12, false)).toBe('8 / 12 students enrolled');
  });
});
