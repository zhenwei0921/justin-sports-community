import { z } from 'zod';
import { findMerchant } from '@/lib/catalog';
import { isMemberClubId } from '@/lib/member-clubs';
import { chatAttachmentSchema } from '@/lib/inbox';

const clubId = z.string().regex(/^[a-z0-9-]{2,80}$/).refine(id => !!findMerchant(id) || isMemberClubId(id), 'Unknown club.');
/** Every club action names the identity (personal user ID or managed identity) acting in the community. */
const identity = z.string().trim().min(1).max(100);
export const clubIdSchema = z.object({ clubId, identity });
export const identityOnlySchema = z.object({ identity });
/** A club chat channel; left out means the built-in General channel. */
const channel = z.string().uuid().optional();
export const clubChatSchema = clubIdSchema.extend({ channel });
export const clubChannelSchema = clubIdSchema.extend({ channelId: z.string().uuid().optional(), name: z.string().trim().min(1, 'Name the channel.').max(40), private: z.boolean().optional() });
export const clubChannelDeleteSchema = clubIdSchema.extend({ channelId: z.string().uuid() });
/** Unread messages in a channel count from when this member last opened that channel, or from when they joined. */
export function channelSince(marks: { channel: string; last_read_at: string }[], channelId: string, joinedAt: string): string {
  return marks.find(m => m.channel === channelId)?.last_read_at ?? joinedAt;
}
export const clubMessageSchema = clubIdSchema.extend({ content: z.string().trim().max(2000).default(''), attachment: chatAttachmentSchema.optional(), channel })
  .refine(v => v.content.length > 0 || !!v.attachment, { message: 'Write a message or add an attachment.' });
/** Group chat files must sit in the sender's own folder for this club. */
export function validClubAttachmentPath(path: string, userId: string, clubId: string): boolean {
  const parts = path.split('/');
  const file = parts[3] ?? '';
  return parts.length === 4 && parts[0] === userId && parts[1] === 'club-chats' && parts[2] === clubId && /^[A-Za-z0-9._-]{1,200}$/.test(file) && !file.startsWith('.');
}
export const joinSchema = clubIdSchema.extend({ join: z.boolean() });
export const clubSettingsSchema = clubIdSchema.extend({ joinMode: z.enum(['open', 'approval']), membersPublic: z.boolean(), publicBrowse: z.boolean(), membersCanUpload: z.boolean().default(true), membersCanHost: z.boolean().default(false), channelsDisabled: z.boolean().default(false), membersCanCreateChannels: z.boolean().default(false) });
/** Club events: managers always host; members only while the club allows it. Guests never do. */
export const canHostClubEvent = (manager: boolean, member: boolean, membersCanHost: boolean) => manager || (member && membersCanHost);
/** Members-only events are shown to approved members, club managers and the event's own host. */
export const canSeeClubEvent = (membersOnly: boolean, viewer: { member: boolean; manager: boolean; host: boolean }) => !membersOnly || viewer.member || viewer.manager || viewer.host;
/** The site-wide public feed (Arena, merchant event tabs, search) is read without a session, so it carries open events only. */
export const isPublicClubEvent = (membersOnly: boolean) => canSeeClubEvent(membersOnly, { member: false, manager: false, host: false });
export const clubMuteSchema = clubIdSchema.extend({ muted: z.boolean() });
export const clubTransferSchema = clubIdSchema.extend({ memberKey: identity });
export const hostedEventId = z.string().regex(/^hosted-[0-9a-f-]{36}$/);
/** Forum/library photos: managers and moderators always; members only while the club allows it. */
export const canAttachPhotos = (privileged: boolean, membersCanUpload: boolean) => privileged || membersCanUpload;
export const reviewMemberSchema = clubIdSchema.extend({ memberKey: identity, approve: z.boolean() });
export const memberRoleSchema = clubIdSchema.extend({ memberKey: identity, role: z.enum(['member', 'moderator', 'admin']) });
export const memberTitleSchema = clubIdSchema.extend({ memberKey: identity, title: z.string().trim().max(24), style: z.enum(['lime','gold','blue','red','purple','silver']).default('lime') });
export type ClubRole = 'manager' | 'moderator' | 'member';
/** Badge shown in the member list: the owner outranks any stored role. */
export function memberBadge(key: string, ownerKey: string, role: string): 'owner' | 'admin' | 'moderator' | 'member' {
  if (key === ownerKey) return 'owner';
  return role === 'admin' || role === 'moderator' ? role : 'member';
}
/** Forum management rights by club role: managers and moderators moderate; members manage only their own content. */
export function forumRights(role: ClubRole, isAuthor: boolean) {
  const mod = role === 'manager' || role === 'moderator';
  return { canDelete: mod || isAuthor, canAnnounce: mod, canAssignRoles: role === 'manager' };
}

export type JoinMode = 'open' | 'approval';
/** Status a new member receives: managers always join directly; approval clubs put others on a waiting list. */
export function joinStatus(mode: JoinMode, isManager: boolean): 'approved' | 'pending' {
  return mode === 'approval' && !isManager ? 'pending' : 'approved';
}

export const forumPostSchema = z.object({
  clubId, identity,
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(4000),
  announcement: z.boolean().default(false),
  photos: z.array(z.string().max(250)).max(20).default([]),
  /** Library uploads are stored with the forum's photo rules but stay out of the Feed and send no notification. */
  libraryOnly: z.boolean().default(false),
  eventId: z.string().regex(/^[A-Za-z0-9_-]{1,120}$/).optional(),
});
export const forumDeleteSchema = z.object({ clubId, identity, postId: z.string().uuid() });
export const forumReplySchema = forumDeleteSchema.extend({ body: z.string().trim().min(1).max(1000) });
export const forumReplyDeleteSchema = z.object({ clubId, identity, replyId: z.string().uuid() });

export function validForumPhoto(path: string, userId: string, clubId: string): boolean {
  const parts = path.split('/');
  return z.string().uuid().safeParse(userId).success && /^[a-z0-9-]{2,80}$/.test(clubId)
    && parts.length === 4 && parts[0] === userId && parts[1] === 'club-forums' && parts[2] === clubId
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/.test(parts[3] ?? '');
}

/** Channel permissions: club managers and the channel creator are channel admins; others hold the role on their channel-member row. */
export type ChannelRole = 'admin' | 'moderator' | 'member' | '';
export function channelRole(identity: string, c: { manager: boolean; createdByKey: string; role?: string | undefined }): ChannelRole {
  if (c.manager || (!!c.createdByKey && c.createdByKey === identity)) return 'admin';
  return c.role === 'admin' || c.role === 'moderator' || c.role === 'member' ? c.role : '';
}
/** Public channels are open to every club member; private ones only to people holding a channel role. */
export const canSeeChannel = (isPrivate: boolean, role: ChannelRole) => !isPrivate || role !== '';
/** General ('') always accepts messages; archived sub-channels are read-only for everyone. */
export const canPostChannel = (channelId: string, disabled: boolean, isPrivate: boolean, role: ChannelRole) => !channelId || (!disabled && canSeeChannel(isPrivate, role));
export const canCreateChannel = (manager: boolean, membersAllowed: boolean, disabled: boolean) => !disabled && (manager || membersAllowed);
export const channelMemberSchema = clubIdSchema.extend({ channelId: z.string().uuid(), memberKey: identity, action: z.enum(['add', 'remove', 'moderator', 'member', 'transfer']) });
