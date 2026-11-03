import { z } from 'zod';
import { findMerchant } from '@/lib/catalog';

export const clubIdSchema = z.object({ clubId: z.string().regex(/^[a-z0-9-]{2,80}$/).refine(id => !!findMerchant(id), 'Unknown club.') });
export const clubMessageSchema = clubIdSchema.extend({ content: z.string().trim().min(1).max(2000) });
export const joinSchema = clubIdSchema.extend({ join: z.boolean() });
