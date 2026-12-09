/** Browser-safe schedule and library rules shared by the club Events and Library tabs. */
export type EventPhase = 'live' | 'upcoming' | 'past' | 'regular';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Event times are wall-clock times in Malaysia, Singapore and Hong Kong (UTC+8). Every region on the site shares that offset. */
const SITE_OFFSET = 8 * HOUR;

const pad = (n: number) => String(n).padStart(2, '0');
const startOfDay = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** Start of an event in ms, or null for weekly sessions without a fixed date. A time without a zone is read as UTC+8 so the server and every browser agree. */
export function eventStart(date: string): number | null {
  const at = Date.parse(date);
  if (Number.isNaN(at)) return null;
  if (/(Z|[+-]\d\d:?\d\d)$/i.test(date.trim())) return at;
  const d = new Date(at);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()) - SITE_OFFSET;
}
/** When an event ends: the host's end time, or 23:59 on the event's local day when none was set. Null for weekly sessions. */
export function eventEnd(date: string, endsAt?: string): number | null {
  const start = eventStart(date);
  if (start === null) return null;
  const custom = endsAt ? eventStart(endsAt) : null;
  if (custom !== null && custom > start) return custom;
  const local = new Date(start + SITE_OFFSET);
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 23, 59, 59, 999) - SITE_OFFSET;
}
/** upcoming: not started. live: started and not over. past: over. regular: a weekly session. */
export function eventPhase(date: string, now: number, endsAt?: string): EventPhase {
  const start = eventStart(date); const end = eventEnd(date, endsAt);
  if (start === null || end === null) return 'regular';
  if (start > now) return 'upcoming';
  return now <= end ? 'live' : 'past';
}
/** The site-wide split: Ongoing is happening now or still to come (weekly sessions always count); Past is archived. */
export type Lifecycle = 'ongoing' | 'past';
export const eventLifecycle = (date: string, now: number, endsAt?: string): Lifecycle => (eventPhase(date, now, endsAt) === 'past' ? 'past' : 'ongoing');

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
