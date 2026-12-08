import { sharedClubId } from '@/lib/club-presentation';
import { z } from 'zod';
import { chatAttachmentSchema, chatKeySchema, inboxIdentitySchema } from '@/lib/inbox';

export const groupSchema = inboxIdentitySchema.extend({ groupId: z.string().uuid() });
export const createGroupSchema = inboxIdentitySchema.extend({
  title: z.string().trim().min(1, 'Name your group.').max(80),
  members: z.array(chatKeySchema).min(1, 'Choose at least one person.').max(49, 'A group can have up to 50 people.'),
});
export const sendGroupSchema = groupSchema.extend({ text: z.string().trim().max(2000).default(''), attachment: chatAttachmentSchema.optional(), as: chatKeySchema.optional() })
  .refine(v => v.text.length > 0 || !!v.attachment, { message: 'Write a message or add an attachment.' });

export const updateGroupSchema = groupSchema.extend({ title: z.string().trim().min(1, 'Name your group.').max(80), avatar: z.string().max(400).default('') });
export const addGroupMembersSchema = groupSchema.extend({ members: z.array(chatKeySchema).min(1, 'Choose at least one person.').max(49) });
export const groupMemberSchema = groupSchema.extend({ member: chatKeySchema });
/** Who may do what in group settings: everyone edits name/photo and adds people; only the owner removes or hands over. */
export function groupRights(role: 'owner' | 'member' | string) {
  const owner = role === 'owner';
  return { editDetails: true, addMembers: true, removeMembers: owner, transferOwnership: owner };
}

/** Group attachments must live in `<uid>/group-chats/<groupId>/<file>`. */
export function validGroupAttachmentPath(path: string, userId: string, groupId: string): boolean {
  const parts = path.split('/');
  const file = parts[3] ?? '';
  return parts.length === 4 && parts[0] === userId && parts[1] === 'group-chats' && parts[2] === groupId && /^[A-Za-z0-9._-]{1,200}$/.test(file) && !file.startsWith('.');
}

/** WhatsApp-style one-line preview of a chat message, labelling attachments by type. */
export function messagePreview(content: string, kind: string | null | undefined, name: string | null | undefined, zh = false): string {
  if (sharedClubId(content)) return zh ? '俱乐部邀请' : 'Club invitation';
  if (!kind) return content;
  const placeholder = content === `📎 ${name ?? ''}`;
  const voice = kind === 'audio' && (name ?? '').startsWith('voice-message');
  const icon = kind === 'image' ? '📷' : kind === 'video' ? '🎬' : kind === 'audio' ? (voice ? '🎤' : '🎵') : '📎';
  const label = kind === 'image' ? (zh ? '照片' : 'Photo') : kind === 'video' ? (zh ? '视频' : 'Video') : kind === 'audio' ? (voice ? (zh ? '语音消息' : 'Voice message') : (zh ? '音频' : 'Audio')) : (name || (zh ? '文件' : 'File'));
  return placeholder ? `${icon} ${label}` : `${icon} ${content}`;
}

/** Short relative timestamp: now / 5m / 3h / Yesterday / weekday / date. */
export function relativeTime(iso: string, now: Date, zh = false): string {
  const then = new Date(iso);
  const mins = Math.floor((now.getTime() - then.getTime()) / 60000);
  if (mins < 1) return zh ? '刚刚' : 'now';
  if (mins < 60) return zh ? `${mins}分钟` : `${mins}m`;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (then.getTime() >= startOfToday) return then.toLocaleTimeString(zh ? 'zh-CN' : 'en-MY', { hour: '2-digit', minute: '2-digit' });
  const days = Math.ceil((startOfToday - then.getTime()) / 86400000);
  if (days <= 1) return zh ? '昨天' : 'Yesterday';
  if (days < 7) return then.toLocaleDateString(zh ? 'zh-CN' : 'en-MY', { weekday: 'short' });
  return then.toLocaleDateString(zh ? 'zh-CN' : 'en-MY', { day: 'numeric', month: 'short' });
}
