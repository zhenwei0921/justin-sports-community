import { z } from 'zod';

export const aiTextSchema = z.string().trim().min(1).max(2000);
export const aiRequestSchema = z.object({
  messages: z.array(z.object({
    id: z.string().min(1).max(200),
    role: z.enum(['user', 'assistant']),
    parts: z.array(z.object({ type: z.literal('text'), text: z.string().max(2000) }).passthrough()).min(1).max(10),
  }).passthrough()).min(1).max(500),
});
export const enquirySchema = z.object({ text: aiTextSchema });
// Only the newest user turn is accepted from the browser; earlier history is server-owned.
export const latestAiMessageSchema = z.object({
  id: z.string().min(1).max(200),
  role: z.literal('user'),
  parts: z.array(z.object({ type: z.literal('text'), text: z.string().max(2000) })).min(1).max(10),
}).transform(message => ({ ...message, parts: [{ type: 'text' as const, text: aiTextSchema.parse(message.parts.map(part => part.text).join('')) }] }));

export async function readAiRequest(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Missing request body.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.byteLength;
    if (size > 100000) { await reader.cancel(); throw new Error('Message is too large.'); }
    chunks.push(chunk.value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  const body = JSON.parse(new TextDecoder().decode(bytes));
  if (!Array.isArray(body.messages) || body.messages.length > 500) throw new Error('Invalid messages.');
  return latestAiMessageSchema.parse(body.messages.at(-1));
}
export function isTeamQuestion(text: string) {
  return /partnership|collaborat|sponsor|special request|合作|赞助|贊助|特殊|商务|商務/i.test(text);
}