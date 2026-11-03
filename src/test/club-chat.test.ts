import { describe, expect, it } from 'vitest';
import { clubIdSchema, clubMessageSchema } from '@/lib/club-chat';

describe('club group chat rules', () => {
  it('rejects clubs that are not in the catalogue', () => { expect(clubIdSchema.safeParse({ clubId: 'fake-club' }).success).toBe(false); });
  it('accepts a real club', () => { expect(clubIdSchema.safeParse({ clubId: 'kheow-bin-taekwondo-academy' }).success).toBe(true); });
  it('rejects blank messages', () => { expect(clubMessageSchema.safeParse({ clubId: 'kheow-bin-taekwondo-academy', content: '   ' }).success).toBe(false); });
  it('rejects messages over 2000 characters', () => { expect(clubMessageSchema.safeParse({ clubId: 'kheow-bin-taekwondo-academy', content: 'a'.repeat(2001) }).success).toBe(false); });
});
