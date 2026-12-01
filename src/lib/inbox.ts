import { z } from 'zod';

export const chatKeySchema = z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9-]+$/);
export const inboxIdentitySchema = z.object({ identity: chatKeySchema });
export const openChatSchema = inboxIdentitySchema.extend({ recipient: chatKeySchema, as: chatKeySchema.optional() }).refine(v => (v.as ?? v.identity) !== v.recipient, { message: 'Choose another member.' });
/** Identities a signed-in account may speak as: the active identity, or (for JustIn Sports) any page it manages. */
export function canSendAs(identity: string, as: string, inboxKeys: string[]) { return as === identity || inboxKeys.includes(as); }
export const threadSchema = inboxIdentitySchema.extend({ threadId: z.string().uuid() });
export const readMessagesSchema = threadSchema.extend({ messageIds: z.array(z.string().uuid()).min(1).max(200) });
export const notificationSchema = inboxIdentitySchema.extend({ notificationId: z.string().uuid() });
export const CHAT_ATTACHMENT_MAX_BYTES = 25 * 1024 * 1024;
export type ChatAttachmentKind = 'image' | 'video' | 'audio' | 'file';
export function chatAttachmentKind(type: string): ChatAttachmentKind {
  return type.startsWith('image/') ? 'image' : type.startsWith('video/') ? 'video' : type.startsWith('audio/') ? 'audio' : 'file';
}
export function validChatAttachmentPath(path: string, userId: string, threadId: string): boolean {
  const parts = path.split('/');
  return parts.length === 4 && parts[0] === userId && parts[1] === 'direct-chats' && parts[2] === threadId && /^[A-Za-z0-9._-]{1,200}$/.test(parts[3] ?? '') && !(parts[3] ?? '').startsWith('.');
}
export const chatAttachmentSchema = z.object({ path: z.string().min(1).max(400), kind: z.enum(['image','video','audio','file']), name: z.string().trim().min(1).max(160) });
export const sendMessageSchema = threadSchema.extend({ text: z.string().trim().max(2000).default(''), attachment: chatAttachmentSchema.optional() })
  .refine(v => v.text.length > 0 || !!v.attachment, { message: 'Write a message or add an attachment.' });
export function canReadChat(identity: string, first: string, second: string) { return identity === first || identity === second; }
export function incomingUnreadIds(messages: { id: string; sender_key: string; read_at: string | null }[], identity: string) {
  return messages.filter(message => message.sender_key !== identity && !message.read_at).map(message => message.id);
}
export const peopleSearchSchema = inboxIdentitySchema.extend({ query: z.string().trim().max(60) });
/** Escapes wildcard characters so a typed name is matched literally. */
export const likePattern = (query: string) => `%${query.replace(/[\\%_]/g, m => `\\${m}`)}%`;
/** The profile ID inside a pasted member or page link; empty when the text is not such a link. */
export function recipientFromInput(input: string) {
  const match = /\/(?:members|merchants)\/([^/?#\s]+)/.exec(input.trim());
  return match?.[1] && chatKeySchema.safeParse(match[1]).success ? match[1] : '';
}
/** Search order: exact name, then starts-with, then contains; ties alphabetical. */
export function rankPeople<T extends { name: string }>(people: T[], query: string) {
  const q = query.trim().toLowerCase();
  const score = (n: string) => { const v = n.toLowerCase(); return v === q ? 0 : v.startsWith(q) ? 1 : 2; };
  return [...people].sort((a, b) => score(a.name) - score(b.name) || a.name.localeCompare(b.name));
}
