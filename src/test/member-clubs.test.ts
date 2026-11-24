import { describe, expect, it } from 'vitest';
import { createClubSchema, isMemberClubId, memberClubId } from '@/lib/member-clubs';
import { clubIdSchema } from '@/lib/club-chat';

const input = { name: 'Neighbourhood Runners', kind: 'club', sport: 'running', region: 'Kuala Lumpur' };
describe('member-created clubs', () => {
  it('accepts clubs and academies', () => {
    expect(createClubSchema.parse(input).kind).toBe('club');
    expect(createClubSchema.parse({ ...input, kind: 'academy' }).kind).toBe('academy');
    expect(createClubSchema.safeParse({ ...input, kind: 'admin' }).success).toBe(false);
  });
  it('requires a discoverable sport and a named location', () => {
    expect(createClubSchema.safeParse({ ...input, sport: 'invented-sport' }).success).toBe(false);
    expect(createClubSchema.safeParse({ ...input, region: '' }).success).toBe(false);
    expect(createClubSchema.safeParse({ ...input, region: 'Sydney' }).success).toBe(true);
  });
  it('namespaces generated IDs and accepts them in community actions', () => {
    const id = memberClubId('Neighbourhood Runners', 'abc12345');
    expect(id).toBe('club-neighbourhood-runners-abc12345');
    expect(isMemberClubId(id)).toBe(true);
    expect(clubIdSchema.safeParse({ clubId: id, identity: 'lin-yu' }).success).toBe(true);
    expect(isMemberClubId('justin-running-club')).toBe(false);
  });
});