import { describe, expect, it } from 'vitest';
import { cleanDetails, detailKindFor, emptyDetails, normalizeDetails, profileDetailsSchema } from '@/lib/profile-details';

describe('profile details template', () => {
  it('uses the venue template for clubs, academies, venues and merchants', () => {
    for (const label of ['club', 'academy', 'sports venue', 'merchant']) expect(detailKindFor(label)).toBe('venue');
    for (const label of ['user', 'coach', 'athlete', 'Brand Ambassador']) expect(detailKindFor(label)).toBe('person');
  });
  it('shows every template section by default so owners can choose what to hide', () => {
    expect(emptyDetails('person').visible).toEqual(['story', 'experience', 'achievements', 'gear']);
    expect(emptyDetails('venue').visible).toContain('prices');
  });
  it('drops sections that do not belong to the profile type', () => {
    const d = normalizeDetails({ visible: ['story', 'prices', 'gear'] }, 'person');
    expect(d.visible).toEqual(['story', 'gear']);
  });
  it('removes blank template rows before saving', () => {
    const d = cleanDetails({ ...emptyDetails('venue'), prices: [{ item: 'Court hour', price: 'RM 20' }, { item: '', price: ' ' }] }, 'venue');
    expect(d.prices).toEqual([{ item: 'Court hour', price: 'RM 20' }]);
  });
  it('only accepts http(s) website links', () => {
    expect(profileDetailsSchema.safeParse({ website: 'javascript:alert(1)' }).success).toBe(false);
    expect(profileDetailsSchema.safeParse({ website: 'https://justin.example' }).success).toBe(true);
  });
  it('limits sport tags to 12', () => {
    expect(profileDetailsSchema.safeParse({ sports: Array.from({ length: 13 }, (_, i) => `s${i}`) }).success).toBe(false);
  });
});
