import { z } from 'zod';
import { findMerchant } from '@/lib/catalog';
import { isMemberClubId } from '@/lib/member-clubs';

export const clubIdSchema = z.object({ clubId: z.string().regex(/^[a-z0-9-]{2,80}$/).refine(id => !!findMerchant(id) || isMemberClubId(id), 'Unknown club.') });
export const clubMessageSchema = clubIdSchema.extend({ content: z.string().trim().min(1).max(2000) });
export const joinSchema = clubIdSchema.extend({ join: z.boolean() });
export const clubSettingsSchema = clubIdSchema.extend({ joinMode: z.enum(['open', 'approval']), membersPublic: z.boolean() });
export const reviewMemberSchema = clubIdSchema.extend({ userId: z.string().uuid(), approve: z.boolean() });

export type JoinMode = 'open' | 'approval';
/** Status a new member receives: managers always join directly; approval clubs put others on a waiting list. */
export function joinStatus(mode: JoinMode, isManager: boolean): 'approved' | 'pending' {
  return mode === 'approval' && !isManager ? 'pending' : 'approved';
}

export const forumPostSchema = z.object({
  clubId: clubIdSchema.shape.clubId,
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(4000),
  announcement: z.boolean().default(false),
  photos: z.array(z.string().max(250)).max(20).default([]),
});
export const forumDeleteSchema = z.object({ clubId: clubIdSchema.shape.clubId, postId: z.string().uuid() });

export function validForumPhoto(path: string, userId: string, clubId: string): boolean {
  const parts = path.split('/');
  return z.string().uuid().safeParse(userId).success && /^[a-z0-9-]{2,80}$/.test(clubId)
    && parts.length === 4 && parts[0] === userId && parts[1] === 'club-forums' && parts[2] === clubId
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/.test(parts[3] ?? '');
}
