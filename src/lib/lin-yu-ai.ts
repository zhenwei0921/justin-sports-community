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
export const INTENT_TYPES = ['event', 'sponsor', 'venue', 'other'] as const;
export type IntentType = typeof INTENT_TYPES[number];
export const intentTypeLabel: Record<IntentType, [string, string]> = { event: ['Event partnership', '赛事合作'], sponsor: ['Sponsorship', '赞助招商'], venue: ['Venue onboarding', '场馆入驻'], other: ['Other', '其他合作'] };
export const intentSchema = z.object({
  type: z.enum(INTENT_TYPES),
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(6).max(30).regex(/^[0-9+()\-\s]+$/),
  message: z.string().trim().min(1).max(1200),
});
export type IntentInput = z.infer<typeof intentSchema>;
/** One structured enquiry message for the management inbox (it lands in the Enquiries list like any Lin Yu forward). */
export function buildIntentText(input: IntentInput): string {
  const i = intentSchema.parse(input);
  return `【合作意向 / Partnership intent】\n类型 Type: ${intentTypeLabel[i.type][1]} / ${intentTypeLabel[i.type][0]}\n联系人 Contact: ${i.name}\n电话 Phone: ${i.phone}\n简述 Details: ${i.message}`.slice(0, 2000);
}
