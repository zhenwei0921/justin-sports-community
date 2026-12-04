/** Browser-safe schedule and library rules shared by the club Events and Library tabs. */
export type EventPhase = 'live' | 'upcoming' | 'past' | 'regular';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Events have a start time only, so one counts as "happening now" for three hours after it starts. */
export const LIVE_HOURS = 3;
/** Photos posted from an event's start until three days later count as photos from that event. */
export const RECAP_DAYS = 3;

const pad = (n: number) => String(n).padStart(2, '0');
const startOfDay = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };

export function eventPhase(date: string, now: number): EventPhase {
  const at = Date.parse(date);
  if (Number.isNaN(at)) return 'regular';
  if (at > now) return 'upcoming';
  return now - at <= LIVE_HOURS * HOUR ? 'live' : 'past';
}

/** Local calendar day, e.g. 2026-12-05; empty for sessions without a fixed date. */
export function dayKey(date: string | number): string {
  const at = typeof date === 'number' ? date : Date.parse(date);
  if (Number.isNaN(at)) return '';
  const d = new Date(at);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The days shown in the calendar strip, starting today. */
export function dayStrip(now: number, days = 28): { key: string; date: Date }[] {
  const first = new Date(startOfDay(now));
  return Array.from({ length: days }, (_, i) => { const date = new Date(first); date.setDate(first.getDate() + i); return { key: dayKey(date.getTime()), date }; });
}

/** Whole calendar days until the event: 0 today, 1 tomorrow; null when it has started or has no fixed date. */
export function daysUntil(date: string, now: number): number | null {
  const at = Date.parse(date);
  if (Number.isNaN(at) || at <= now) return null;
  return Math.round((startOfDay(at) - startOfDay(now)) / DAY);
}

/** The most recent event a photo belongs to, by when it was posted. */
export function eventForPhoto<E extends { id: string; date: string }>(postedAt: string, events: E[]): E | undefined {
  const at = Date.parse(postedAt);
  if (Number.isNaN(at)) return undefined;
  return events
    .filter(e => { const start = Date.parse(e.date); return !Number.isNaN(start) && at >= start && at <= start + RECAP_DAYS * DAY; })
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0];
}

/** Newest month first; items keep their order inside a month. */
export function groupByMonth<T extends { date: string }>(items: T[]): { month: string; items: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const item of [...items].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))) {
    const month = dayKey(item.date).slice(0, 7);
    if (!month) continue;
    groups.set(month, [...(groups.get(month) ?? []), item]);
  }
  return [...groups].map(([month, list]) => ({ month, items: list }));
}
