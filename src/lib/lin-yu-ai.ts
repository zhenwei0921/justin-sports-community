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
export function isTeamQuestion(text: string) {
  return /partnership|collaborat|sponsor|special request|合作|赞助|贊助|特殊|商务|商務/i.test(text);
}