import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { generateResponse } from '@lovable.dev/ai-gateway';
import { z } from 'zod';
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
  if (tab === 'club' || tab === 'academy' || tab === 'venue') return { tab, picks: [], places: recommendPlaces(input, tab), ai: false };
  const pool = eventsForTab(tab);
  try {
    const catalogue = pool.map(e => ({ id: e.id, title: e.title, kind: e.kind, sport: e.sport, region: e.region, when: e.date, price: e.price, about: e.description }));
    const res = await generateResponse({
      model: 'openai/gpt-6-astra',
      instructions: 'You recommend JustIn Sports activities. Choose up to 4 events of the type the member is browsing ONLY from the catalogue by id, matching the member interests, skill levels, location and weekly availability.',
      input: [{ role: 'user', content: `Return JSON {"picks":[{"eventId":"e1","reason":"one short friendly English sentence"}]}.\n${JSON.stringify({ member: input, catalogue })}` }],
      text: { format: { type: 'json_object' } },
    });
    const text = res.output.flatMap(item => item.type === 'message' ? item.content : []).map(c => c.type === 'output_text' ? c.text : '').join('');
    const picks = sanitizeRecommendations(JSON.parse(text || '{}'), pool);
    return picks.length ? { tab, picks, places: [], ai: true } : { tab, picks: fallbackRecommendations(input, pool), places: [], ai: false };
  } catch (error) {
    console.error('recommendActivities failed', error);
    return { tab, picks: fallbackRecommendations(input, pool), places: [], ai: false };
  }
});
