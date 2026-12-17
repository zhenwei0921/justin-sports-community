import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { generateResponse } from '@lovable.dev/ai-gateway';
import { z } from 'zod';
import { arenaEvents, type ArenaEvent } from '@/lib/catalog';
import { listHostedEvents } from '@/lib/hosted-events.functions';
import { eventPhase } from '@/lib/club-schedule';
import { isPrivateEvent } from '@/lib/event-options';
import { eventsForTab, fallbackRecommendations, recommendPlaces, recommendationTabs, sanitizeRecommendations, type RecommendationInput } from '@/lib/recommendations';

export const recommendActivities = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator((i: unknown) => z.object({ tab: z.enum(recommendationTabs).optional() }).parse(i ?? {})).handler(async ({ context, data }) => {
  const tab = data.tab ?? 'activity';
  const [profile, prefs] = await Promise.all([
    context.supabase.from('profiles').select('location').eq('id', context.userId).single(),
    context.supabase.from('member_preferences').select('sports,skills,availability').eq('user_id', context.userId).single(),
  ]);
  const input: RecommendationInput = {
    sports: prefs.data?.sports ?? [],
    skills: (prefs.data?.skills ?? {}) as Record<string, string>,
    location: profile.data?.location ?? '',
    availability: prefs.data?.availability ?? '',
  };
  if (tab === 'club' || tab === 'academy' || tab === 'venue') return { tab, picks: [], places: recommendPlaces(input, tab), events: {} as Record<string, ArenaEvent>, ai: false };
  // Hosted events join the catalogue. Private and finished events are never pushed.
  const hosted = await listHostedEvents().catch(() => []);
  const pool = eventsForTab(tab, [...hosted, ...arenaEvents].filter(e => !isPrivateEvent(e) && eventPhase(e.date, Date.now(), e.endsAt) !== 'past'));
  const lookup = Object.fromEntries(pool.map(e => [e.id, e]));
  try {
    const catalogue = pool.map(e => ({ id: e.id, title: e.title, kind: e.kind, sport: e.sport, region: e.region, when: e.date, price: e.price, about: e.description, session: e.sessionType, activity: e.activityType, level: e.level, fee: e.feeType, gender: e.gender, ageGroup: e.ageGroup, spots: e.spots }));
    const res = await generateResponse({
      model: 'openai/gpt-6-astra',
      instructions: 'You recommend JustIn Sports activities. Choose up to 4 events of the type the member is browsing ONLY from the catalogue by id, matching the member interests, skill levels (compare with the event level), location and weekly availability, and respecting the gender and age group settings of each event.',
      input: [{ role: 'user', content: `Return JSON {"picks":[{"eventId":"e1","reason":"one short friendly English sentence"}]}.\n${JSON.stringify({ member: input, catalogue })}` }],
      text: { format: { type: 'json_object' } },
    });
    const text = res.output.flatMap(item => item.type === 'message' ? item.content : []).map(c => c.type === 'output_text' ? c.text : '').join('');
    const picks = sanitizeRecommendations(JSON.parse(text || '{}'), pool);
    return picks.length ? { tab, picks, places: [], events: lookup, ai: true } : { tab, picks: fallbackRecommendations(input, pool), places: [], events: lookup, ai: false };
  } catch (error) {
    console.error('recommendActivities failed', error);
    return { tab, picks: fallbackRecommendations(input, pool), places: [], events: lookup, ai: false };
  }
});

/** Picks the topics and sports a member is most likely to enjoy so Community can sort posts for them. */
export const recommendInterests = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ candidates: z.array(z.string().max(40)).max(60), learned: z.array(z.string().max(40)).max(10) }).parse(i))
  .handler(async ({ context, data }) => {
    const prefs = await context.supabase.from('member_preferences').select('sports,skills').eq('user_id', context.userId).single();
    const saved = (prefs.data?.sports ?? []).filter(s => data.candidates.includes(s));
    const fallback = [...new Set([...saved, ...data.learned.filter(s => data.candidates.includes(s))])].slice(0, 4);
    try {
      const res = await generateResponse({
        model: 'openai/gpt-6-astra',
        instructions: 'You choose community feed interests for a sports app member. Choose 2 to 4 items ONLY from candidates, using the member\'s saved sports, skill levels and the topics they already like or follow.',
        input: [{ role: 'user', content: `Return JSON {"interests":["running"]}.\n${JSON.stringify({ candidates: data.candidates, savedSports: prefs.data?.sports ?? [], skills: prefs.data?.skills ?? {}, learnedFromActivity: data.learned })}` }],
        text: { format: { type: 'json_object' } },
      });
      const text = res.output.flatMap(item => item.type === 'message' ? item.content : []).map(c => c.type === 'output_text' ? c.text : '').join('');
      const parsed = z.object({ interests: z.array(z.string()) }).safeParse(JSON.parse(text || '{}'));
      const picked = parsed.success ? [...new Set(parsed.data.interests.filter(s => data.candidates.includes(s)))].slice(0, 4) : [];
      return picked.length ? { interests: picked, ai: true } : { interests: fallback, ai: false };
    } catch (error) {
      console.error('recommendInterests failed', error);
      return { interests: fallback, ai: false };
    }
  });
