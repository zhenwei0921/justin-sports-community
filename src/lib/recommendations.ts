import { z } from 'zod';
import { arenaEvents, merchants, type ArenaEvent, type Merchant } from '@/lib/catalog';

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
  const score = (e: ArenaEvent) => (input.sports.includes(e.sport) ? 2 : 0) + (e.level && input.skills[e.sport] === e.level ? 1 : 0) + (loc && loc.includes(e.region.toLowerCase()) ? 1 : 0);
  return [...events].sort((a, b) => score(b) - score(a)).slice(0, 4).map(e => ({
    eventId: e.id,
    reason: input.sports.includes(e.sport) ? `Matches your ${e.sport} interest.` : 'Popular with the JustIn community.',
  }));
}

export const recommendationTabs = ['sport', 'club', 'academy', 'activity', 'tournament', 'class', 'programme', 'venue'] as const;
export type RecommendationTab = typeof recommendationTabs[number];
export type PlacePick = { merchantId: string; reason: string };

/** Events that belong to the tab the member is looking at (the Sport tab considers every event). */
export function eventsForTab(tab: RecommendationTab, events: ArenaEvent[] = arenaEvents): ArenaEvent[] {
  return tab === 'sport' ? events : events.filter(e => e.kind === tab);
}

/** Clubs, academies or venues ranked by saved sports and location, for the Club / Academy / Venue tabs. */
export function recommendPlaces(input: RecommendationInput, tab: 'club' | 'academy' | 'venue', list: Merchant[] = merchants): PlacePick[] {
  const loc = input.location.toLowerCase();
  const score = (m: Merchant) => (input.sports.includes(m.sport) ? 2 : 0) + (loc && loc.includes(m.region.toLowerCase()) ? 1 : 0);
  return list.filter(m => m.kind === tab).sort((a, b) => score(b) - score(a) || b.followers - a.followers).slice(0, 4).map(m => ({
    merchantId: m.id,
    reason: input.sports.includes(m.sport) ? `Matches your ${m.sport} interest.` : loc && loc.includes(m.region.toLowerCase()) ? `Near you in ${m.region}.` : 'Popular with the JustIn community.',
  }));
}
