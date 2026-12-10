import { describe, expect, it } from 'vitest';
import { guestKey, guestNamesOf, partyOf, registrationSchema } from '@/lib/event-registration';
import { checkFields } from '@/lib/event-fields';

const base = { id: 'hosted-5b2d6f2c-1a0e-4c3e-9f0e-0d2f6a1b7c11', identity: 'u1', name: 'Zhen Wei', phone: '+60 12-345 6789' };
describe('Day 21 partners', () => {
  it('lets each extra place be a name, a member, or just blank, with optional phone', () => {
    const ok = registrationSchema.safeParse({ ...base, partners: [{ name: 'Amy', phone: '+60 11-222 3333' }, { userKey: '5b2d6f2c-1a0e-4c3e-9f0e-0d2f6a1b7c11' }, {}] });
    expect(ok.success).toBe(true);
    expect(registrationSchema.parse(base).partners).toEqual([]);
  });
  it('rejects a bad partner phone and too many partners', () => {
    expect(registrationSchema.safeParse({ ...base, partners: [{ phone: 'abc' }] }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...base, partners: Array(40).fill({}) }).success).toBe(false);
  });
  it('does not force sign-up details on partners', () => {
    expect(checkFields('badminton', {}).ok).toBe(false);
    expect(checkFields('badminton', {}, true).ok).toBe(true);
  });
  it('keeps older saved guest names readable and knows which party a place belongs to', () => {
    expect(guestNamesOf({ [guestKey(2)]: 'Amy' }, 3)).toEqual(['Amy', '']);
    expect(partyOf({ party: 'u1' })).toBe('u1');
    expect(partyOf({})).toBe('');
  });
});
