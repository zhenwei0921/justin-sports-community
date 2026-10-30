import { z } from 'zod';

export const chatKeySchema = z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9-]+$/);
export const inboxIdentitySchema = z.object({ identity: chatKeySchema });
export const openChatSchema = inboxIdentitySchema.extend({ recipient: chatKeySchema }).refine(v => v.identity !== v.recipient, { message: 'Choose another member.' });
export const threadSchema = inboxIdentitySchema.extend({ threadId: z.string().uuid() });
export const readMessagesSchema = threadSchema.extend({ messageIds: z.array(z.string().uuid()).min(1).max(200) });
export const notificationSchema = inboxIdentitySchema.extend({ notificationId: z.string().uuid() });
export const sendMessageSchema = threadSchema.extend({ text: z.string().trim().min(1).max(2000) });
export function canReadChat(identity: string, first: string, second: string) { return identity === first || identity === second; }
export function incomingUnreadIds(messages: { id: string; sender_key: string; read_at: string | null }[], identity: string) {
  return messages.filter(message => message.sender_key !== identity && !message.read_at).map(message => message.id);
}