import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { arenaEvents } from '@/lib/catalog';
import { fallbackRecommendations, sanitizeRecommendations, type RecommendationInput } from '@/lib/recommendations';

export const recommendActivities = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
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
  const key = process.env['LOVABLE_API_KEY'];
  if (!key) return { picks: fallbackRecommendations(input), ai: false };
  try {
    const catalogue = arenaEvents.map(e => ({ id: e.id, title: e.title, kind: e.kind, sport: e.sport, region: e.region, when: e.date, price: e.price, about: e.description }));
    const res = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You recommend JustIn Sports activities. Choose up to 4 events ONLY from the catalogue by id, matching the member interests, skill levels, location and weekly availability. Reply as JSON {"picks":[{"eventId":"e1","reason":"one short friendly English sentence"}]}.' },
          { role: 'user', content: JSON.stringify({ member: input, catalogue }) },
        ],
      }),
    });
    if (!res.ok) throw new Error(`AI ${res.status}`);
    const body = await res.json() as { choices?: { message?: { content?: string } }[] };
    const picks = sanitizeRecommendations(JSON.parse(body.choices?.[0]?.message?.content ?? '{}'));
    return picks.length ? { picks, ai: true } : { picks: fallbackRecommendations(input), ai: false };
  } catch (error) {
    console.error('recommendActivities failed', error);
    return { picks: fallbackRecommendations(input), ai: false };
  }
});
