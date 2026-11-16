import { z } from 'zod';
import { regions, sports } from '@/lib/catalog';

/** Member-created club IDs always start with "club-" so they never collide with catalogue IDs. */
export const MEMBER_CLUB_PREFIX = 'club-';
export const isMemberClubId = (id: string) => /^club-[a-z0-9-]{2,74}$/.test(id);
export function memberClubId(name: string, suffix: string) {
  const slug = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'community';
  return `${MEMBER_CLUB_PREFIX}${slug}-${suffix.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8)}`;
}
export const createClubSchema = z.object({
  identity: z.string().trim().min(1).max(100).optional(),
  name: z.string().trim().min(2).max(80),
  kind: z.enum(['club', 'academy']),
  sport: z.string().refine(s => sports.some(x => x.id === s), 'Choose a sport.'),
  region: z.string().refine(r => (regions as readonly string[]).includes(r), 'Choose a region.'),
  bio: z.string().trim().max(600).default(''),
  address: z.string().trim().max(160).default(''),
  hours: z.string().trim().max(120).default(''),
});
export type CreateClubInput = z.input<typeof createClubSchema>;
export type MemberClub = { id: string; name: string; kind: 'club' | 'academy'; sport: string; region: string; bio: string; address: string; hours: string; ownerId: string; ownerKey?: string | undefined };
