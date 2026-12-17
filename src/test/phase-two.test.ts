import { describe, it, expect } from 'vitest';
import { hostedEventSchema, filterArena, checkoutTotal, merchantOffers } from '@/lib/phase-two';

const draft = { title: 'Crew run', host: 'Alex', kind: 'activity', sport: 'running', region: 'Kuala Lumpur', date: '2026-11-01T07:00', place: 'Titiwangsa', spots: 20, price: 0, description: 'Easy social run.' };
describe('Phase 2 rules', () => {
  it('allows members to host activities', () => expect(hostedEventSchema.parse(draft).kind).toBe('activity'));
  it('allows members to host tournaments', () => expect(hostedEventSchema.parse({ ...draft, kind: 'tournament' }).kind).toBe('tournament'));
  it('lets hosts create classes and programmes as events', () => { expect(hostedEventSchema.safeParse({ ...draft, kind: 'class' }).success).toBe(true); expect(hostedEventSchema.safeParse({ ...draft, kind: 'programme' }).success).toBe(true); expect(hostedEventSchema.safeParse({ ...draft, kind: 'party' }).success).toBe(false); });
  it('supports sport and region cross-filtering', () => expect(filterArena([{ sport: 'running', region: 'Kuala Lumpur' }, { sport: 'running', region: 'Penang' }, { sport: 'cycling', region: 'Kuala Lumpur' }], 'running', 'Kuala Lumpur')).toEqual([{ sport: 'running', region: 'Kuala Lumpur' }]));
  it('includes Basic, Poomsae, Kyorugi and Fitness at Kheow Bin', () => expect(merchantOffers.filter(x => x.merchantId === 'kheow-bin-taekwondo-academy' && x.kind === 'programme').map(x => x.title)).toEqual(['Basic', 'Poomsae', 'Kyorugi', 'Fitness']));
  it('includes merchant membership', () => expect(merchantOffers.some(x => x.merchantId === 'justin-running-club' && x.kind === 'membership')).toBe(true));
  it('calculates checkout quantity totals', () => expect(checkoutTotal(59, 3)).toBe(177));
});