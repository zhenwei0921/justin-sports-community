import { z } from 'zod';

/** Day 15 discovery rules shared by Search, the Arena calendar and the sport survey. */
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** True when an event's stated date falls on `day`: an exact calendar date, or a weekly slot that names that weekday ("Mon & Wed · 5pm"). */
export function eventOnDate(date: string, day: Date) {
  const lower = date.toLowerCase();
  const named = WEEKDAYS.filter(w => new RegExp(`\\b${w}`).test(lower));
  const stamp = /\d{4}/.test(date) ? Date.parse(date) : NaN;
  if (Number.isFinite(stamp)) { const d = new Date(stamp); return d.getFullYear() === day.getFullYear() && d.getMonth() === day.getMonth() && d.getDate() === day.getDate(); }
  return named.includes(WEEKDAYS[day.getDay()] ?? '');
}
export function calendarDays(from: Date, count = 14) {
  return Array.from({ length: count }, (_, i) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + i));
}
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Every word of the query must appear somewhere in the item's text; '#' on a tag is ignored. */
export function matchesQuery(query: string, ...fields: (string | undefined)[]) {
  const words = query.toLowerCase().replace(/#/g, ' ').split(/\s+/).filter(Boolean);
  if (!words.length) return false;
  const text = fields.filter(Boolean).join(' ').toLowerCase().replace(/[\s-]+/g, ' ');
  const tight = text.replace(/ /g, '');
  return words.every(w => text.includes(w) || tight.includes(w));
}
/** Newest first, no duplicates (case-insensitive), at most 8 kept. */
export function addRecentSearch(list: string[], query: string) {
  const q = query.trim(); if (!q) return list;
  return [q, ...list.filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 8);
}
export const searchTabs = ['all', 'posts', 'events', 'people', 'store'] as const;
export type SearchTab = typeof searchTabs[number];
export const hotSearches = ['Taekwondo', 'Badminton', 'Running', 'Lin Yu', 'Penang Shuttlers', 'Fitness', 'Cycling', 'Pickleball'];

export const surveyLevels = ['beginner', 'intermediate', 'advanced'] as const;
export const sportSurveySchema = z.object({
  sports: z.array(z.string().min(1).max(50)).min(1).max(30),
  skills: z.record(z.enum(surveyLevels)),
  location: z.string().trim().max(150),
}).strict();
/** The survey shows once per account until answered or permanently dismissed ("don't remind me"); managed identities never see it. */
export function needsSportSurvey(input: { signedIn: boolean; identity: string; answeredAt: string | null | undefined; skipped: boolean; dismissed?: boolean | null | undefined }) {
  return input.signedIn && !input.identity && !input.answeredAt && !input.skipped && !input.dismissed;
}
