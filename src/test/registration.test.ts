import { describe, expect, it } from 'vitest';
import { registrationSchema } from '@/lib/registration';
const base = { name: 'Test Guardian', email: 'test@example.com', phone: '+60123456789', sport: 'taekwondo', participant_age: 5, programme: 'Basic', consent: true };
describe('Academy registration', () => {
  it('accepts ages 5 through 18', () => {
    expect(registrationSchema.safeParse(base).success).toBe(true);
    expect(registrationSchema.safeParse({ ...base, participant_age: 18 }).success).toBe(true);
    expect(registrationSchema.safeParse({ ...base, participant_age: 4 }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...base, participant_age: 19 }).success).toBe(false);
  });
  it('accepts the four academy programmes only', () => {
    for (const programme of ['Basic', 'Poomsae', 'Kyorugi', 'Fitness']) expect(registrationSchema.safeParse({ ...base, programme }).success).toBe(true);
    expect(registrationSchema.safeParse({ ...base, programme: 'Karate' }).success).toBe(false);
  });
});