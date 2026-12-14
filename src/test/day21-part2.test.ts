import { describe, expect, it } from 'vitest';
import { communityBrandSchema, validClubImagePath } from '@/lib/member-clubs';

describe('Community pictures', () => {
  const owner = 'dfd7cc03-9a08-43af-990b-f106532263ee';
  it('belong to member-created clubs only', () => {
    expect(communityBrandSchema.safeParse({ clubId: 'club-testing-12345678', logo_path: '', cover_path: '' }).success).toBe(true);
    expect(communityBrandSchema.safeParse({ clubId: 'penang-shuttlers', logo_path: '', cover_path: '' }).success).toBe(false);
  });
  it('must sit in the owner club photo folder', () => {
    expect(validClubImagePath(`${owner}/clubs/900a0fb4-f3d5-4730-8fc4-3da149c6ffcf.jpg`, owner)).toBe(true);
    expect(validClubImagePath(`someone-else/clubs/900a0fb4-f3d5-4730-8fc4-3da149c6ffcf.jpg`, owner)).toBe(false);
  });
});
