import { z } from 'zod';

// Browser-safe "sports resume" template shared by the Details page, server functions and tests.
export const detailKinds = ['person', 'venue'] as const;
export type DetailKind = typeof detailKinds[number];
export const skillLevels = ['', 'beginner', 'intermediate', 'advanced', 'professional'] as const;
export const personSections = ['story', 'experience', 'achievements', 'gear'] as const;
export const venueSections = ['story', 'location', 'facilities', 'layout', 'schedule', 'prices', 'coaches', 'players', 'website'] as const;
export type DetailSection = typeof personSections[number] | typeof venueSections[number];
const venueLabels = ['club', 'academy', 'sports venue', 'merchant'];

export function detailKindFor(label: string): DetailKind {
  return venueLabels.includes(label.toLowerCase()) ? 'venue' : 'person';
}
export function sectionsFor(kind: DetailKind): readonly DetailSection[] {
  return kind === 'venue' ? venueSections : personSections;
}

const line = (max: number) => z.string().trim().max(max).default('');
const list = <T extends z.ZodTypeAny>(item: T, max: number) => z.array(item).max(max).default([]);
const allSections = [...new Set([...personSections, ...venueSections])] as [DetailSection, ...DetailSection[]];

export const profileDetailsSchema = z.object({
  sports: list(z.string().trim().min(1).max(40), 12),
  level: z.enum(skillLevels).default(''),
  skills: z.record(z.enum(['beginner', 'intermediate', 'advanced', 'professional'])).default({}),
  venues: list(z.string().trim().min(1).max(80), 8),
  availability: line(500),
  visible: list(z.enum(allSections), allSections.length),
  story: line(4000),
  experience: list(z.object({ title: line(80), org: line(80), years: line(30) }), 12),
  achievements: list(z.object({ title: line(120), year: line(10) }), 15),
  gear: list(z.string().trim().min(1).max(80), 12),
  address: line(240),
  hours: list(z.object({ day: line(40), time: line(60) }), 10),
  facilities: list(z.string().trim().min(1).max(60), 24),
  layout: line(800),
  schedule: list(z.object({ name: line(80), time: line(80), level: line(60) }), 24),
  prices: list(z.object({ item: line(80), price: line(40) }), 24),
  coaches: list(z.object({ name: line(80), role: line(120) }), 16),
  players: list(z.object({ name: line(80), note: line(120) }), 16),
  website: z.union([z.literal(''), z.string().trim().url().max(200).refine(v => /^https?:\/\//i.test(v), 'Use a web address starting with https://')]).default(''),
  instagram: line(80),
});
export type ProfileDetails = z.infer<typeof profileDetailsSchema>;

export function emptyDetails(kind: DetailKind): ProfileDetails {
  return { ...profileDetailsSchema.parse({}), visible: [...sectionsFor(kind)] };
}
/** Parse stored details safely, dropping invalid data and sections that do not belong to this kind. */
export function normalizeDetails(raw: unknown, kind: DetailKind): ProfileDetails {
  const parsed = profileDetailsSchema.safeParse(raw ?? {});
  if (!parsed.success) return emptyDetails(kind);
  const allowed = sectionsFor(kind);
  return { ...parsed.data, skills: Object.fromEntries(parsed.data.sports.map(s => [s, parsed.data.skills[s] || parsed.data.level || 'beginner'])), level: '', visible: parsed.data.visible.filter(s => allowed.includes(s)) };
}
/** Remove blank rows before saving so empty template lines never show publicly. */
export function cleanDetails(details: ProfileDetails, kind: DetailKind): ProfileDetails {
  const filled = <T extends Record<string, string>>(rows: T[]) => rows.filter(r => Object.values(r).some(v => v.trim()));
  const next = profileDetailsSchema.parse({
    ...details, level: '', skills: Object.fromEntries(details.sports.map(s => [s, details.skills[s] || details.level || 'beginner'])),
    experience: filled(details.experience), achievements: filled(details.achievements), hours: filled(details.hours),
    schedule: filled(details.schedule), prices: filled(details.prices), coaches: filled(details.coaches), players: filled(details.players),
    sports: details.sports.filter(Boolean), venues: details.venues.filter(Boolean), gear: details.gear.filter(Boolean), facilities: details.facilities.filter(Boolean),
  });
  return { ...next, visible: next.visible.filter(s => sectionsFor(kind).includes(s)) };
}
export function isSectionShown(details: ProfileDetails, section: DetailSection) {
  return details.visible.includes(section);
}

export const storyTemplates: Record<DetailKind, { id: string; label: string; text: string }[]> = {
  person: [
    { id: 'athlete', label: 'Athlete story', text: 'How I started:\n\nWhat I train for:\n\nMy proudest moment:\n\nWhat I want to achieve next:' },
    { id: 'coach', label: 'Coach profile', text: 'Coaching background:\n\nWho I coach (ages / levels):\n\nMy coaching style:\n\nCertifications:' },
    { id: 'hobby', label: 'Weekend player', text: 'Why I love this sport:\n\nWhen you can find me playing:\n\nLooking for partners who:' },
  ],
  venue: [
    { id: 'club', label: 'Club introduction', text: 'Who we are:\n\nWhat we offer:\n\nWho can join:\n\nHow to get started:' },
    { id: 'academy', label: 'Academy programme', text: 'Our teaching philosophy:\n\nProgrammes and age groups:\n\nCoaching team highlights:\n\nTrial class information:' },
  ],
};
