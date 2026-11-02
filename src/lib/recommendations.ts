import { z } from 'zod';
import { arenaEvents, type ArenaEvent } from '@/lib/catalog';

export type RecommendationInput = { sports: string[]; skills: Record<string, string>; location: string; availability: string };
export type Recommendation = { eventId: string; reason: string };

export const aiRecommendationSchema = z.object({
  picks: z.array(z.object({ eventId: z.string().max(20), reason: z.string().trim().min(1).max(240) })).max(6),
});

/** Keeps only real catalogue events, removes duplicates and caps at 4 so AI cannot invent activities. */
export function sanitizeRecommendations(raw: unknown, events: ArenaEvent[] = arenaEvents): Recommendation[] {
  const parsed = aiRecommendationSchema.safeParse(raw);
  if (!parsed.success) return [];
  const ids = new Set(events.map(e => e.id));
  const seen = new Set<string>();
  return parsed.data.picks.filter(p => ids.has(p.eventId) && !seen.has(p.eventId) && seen.add(p.eventId)).slice(0, 4);
}

/** Rule-based fallback when AI is unavailable: matching sport first, then matching region. */
export function fallbackRecommendations(input: RecommendationInput, events: ArenaEvent[] = arenaEvents): Recommendation[] {
  const loc = input.location.toLowerCase();
  const score = (e: ArenaEvent) => (input.sports.includes(e.sport) ? 2 : 0) + (loc && loc.includes(e.region.toLowerCase()) ? 1 : 0);
  return [...events].sort((a, b) => score(b) - score(a)).slice(0, 4).map(e => ({
    eventId: e.id,
    reason: input.sports.includes(e.sport) ? `Matches your ${e.sport} interest.` : 'Popular with the JustIn community.',
  }));
}
