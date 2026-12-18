import { describe, expect, it } from 'vitest';
import { sports } from '@/lib/catalog';
import { currentFee, entriesPerDivision, entrySize, kitNeedsDiet, kitNeedsSize, registrationClosed, startingFee, totalSeats, tournamentConfig, tournamentSchema } from '@/lib/tournament-options';

const d = (o: object) => ({ id: 'a', name: 'Open', entry: 'pair', max: 32, fee: 120, ...o }) as never;
describe('tournament options', () => {
  it('uses the early-bird fee until its date (Malaysia time)', () => {
    const div = d({ earlyFee: 90, earlyUntil: '2026-12-20' });
    expect(currentFee(div, Date.parse('2026-12-20T23:00:00+08:00'))).toBe(90);
    expect(currentFee(div, Date.parse('2026-12-21T00:30:00+08:00'))).toBe(120);
  });
  it('closes registration at the end of the deadline day', () => {
    expect(registrationClosed({ regDeadline: '2026-12-20' }, Date.parse('2026-12-20T22:00:00+08:00'))).toBe(false);
    expect(registrationClosed({ regDeadline: '2026-12-20' }, Date.parse('2026-12-21T00:01:00+08:00'))).toBe(true);
    expect(registrationClosed(undefined, 0)).toBe(false);
  });
  it('counts seats and entries per division', () => {
    const t = { divisions: [d({}), d({ id: 'b', entry: 'individual', max: 10, fee: 50 })] };
    expect(totalSeats(t)).toBe(74);
    expect(startingFee(t, 0)).toBe(50);
    expect(entrySize({ entry: 'team', teamSize: 5 })).toBe(5);
    const rows = [{ status: 'going', fields: { division: 'a' } }, { status: 'going', fields: { division: 'a', party: 'x' } }, { status: 'waitlist', fields: { division: 'a' } }, { status: 'going', fields: { division: 'b' } }];
    expect(entriesPerDivision(rows)).toEqual({ a: 1, b: 1 });
  });
  it('kit items trigger sign-up questions', () => {
    expect(kitNeedsSize({ kit: { items: ['jersey'] } })).toBe(true);
    expect(kitNeedsSize({ kit: { items: ['medal'] } })).toBe(false);
    expect(kitNeedsDiet({ kit: { items: ['meal'] } })).toBe(true);
  });
  it('validates a tournament and has presets for every sport', () => {
    expect(tournamentSchema.safeParse({ tier: 'club', divisions: [] }).success).toBe(false);
    expect(tournamentSchema.safeParse({ tier: 'club', divisions: [d({})] }).success).toBe(true);
    for (const s of sports) { const c = tournamentConfig(s.id); expect(c.presets.length).toBeGreaterThan(0); expect(c.formats.length).toBeGreaterThan(0); }
  });
});
