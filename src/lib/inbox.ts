import { z } from 'zod';

export const chatKeySchema = z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9-]+$/);
export const inboxIdentitySchema = z.object({ identity: chatKeySchema });
export const openChatSchema = inboxIdentitySchema.extend({ recipient: chatKeySchema }).refine(v => v.identity !== v.recipient, { message: 'Choose another member.' });
export const threadSchema = inboxIdentitySchema.extend({ threadId: z.string().uuid() });
export const sendMessageSchema = threadSchema.extend({ text: z.string().trim().min(1).max(2000) });
export function canReadChat(identity: string, first: string, second: string) { return identity === first || identity === second; }