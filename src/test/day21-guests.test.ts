import { describe, expect, it } from 'vitest';
import { guestKey, guestNamesOf, registrationSchema } from '@/lib/event-registration';

const base = { id: 'hosted-5b2d6f2c-1a0e-4c3e-9f0e-0d2f6a1b7c11', identity: 'u1', name: 'Zhen Wei', phone: '+60 12-345 6789', guests: 3 };
describe('Day 21 guest names', () => {
  it('accepts names for the extra places and rejects too many', () => {
    expect(registrationSchema.safeParse({ ...base, guestNames: ['Amy', 'Ben'] }).success).toBe(true);
    expect(registrationSchema.safeParse({ ...base, guestNames: Array(40).fill('x') }).success).toBe(false);
    expect(registrationSchema.parse(base).guestNames).toEqual([]);
  });
  it('reads saved names back by place, blank when not given', () => {
    expect(guestNamesOf({ [guestKey(2)]: 'Amy' }, 3)).toEqual(['Amy', '']);
    expect(guestNamesOf({}, 1)).toEqual([]);
  });
});
