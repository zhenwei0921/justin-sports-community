import { z } from 'zod';
import { arenaEvents, type ArenaEvent } from '@/lib/catalog';
import { eventPhase } from '@/lib/club-schedule';
import { programmeEvents } from '@/lib/phase-two';

/** Browser-safe rules for event sign-ups, tickets and check-in, shared by the event page and its server functions. */
export type EventStatus = 'open' | 'few' | 'full' | 'ongoing' | 'ended';
/** "Few spots left" shows once this many places or fewer remain. */
export const FEW_SPOTS = 3;
export const MAX_PARTY = 4;
/** Tournament teams can be larger than a +N party of friends. */
export const TOURNAMENT_MAX_PARTY = 12;

export const eventIdSchema = z.string().min(1).max(60).regex(/^[A-Za-z0-9_-]+$/);
const identity = z.string().trim().min(1).max(100);
export const eventViewerSchema = z.object({ id: eventIdSchema, identity });
const partnerSchema = z.object({
  name: z.string().trim().max(80).default(''),
  phone: z.string().trim().max(30).refine(v => v === '' || /^\+?[0-9][0-9 -]{6,18}$/.test(v), 'Enter a valid phone number for your partner.').default(''),
  userKey: z.string().uuid().optional(),
  fields: z.record(z.string().max(40), z.string().max(80)).default({}),
});
export type PartnerInput = z.input<typeof partnerSchema>;
export const registrationSchema = eventViewerSchema.extend({
  name: z.string().trim().min(1, 'Enter your name.').max(80),
  phone: z.string().trim().regex(/^\+?[0-9][0-9 -]{6,18}$/, 'Enter a valid phone number.'),
  note: z.string().trim().max(300).default(''),
  guests: z.coerce.number().int().min(1).max(TOURNAMENT_MAX_PARTY).default(1),
  fields: z.record(z.string().max(40), z.string().max(80)).default({}),
  /** Each extra place is its own attendee: a name (or a chosen member), optional phone and optional sign-up details. */
  partners: z.array(partnerSchema).max(TOURNAMENT_MAX_PARTY - 1).default([]),
  /** Tournament sign-up: the division entered, the team name and the kit size. */
  division: z.string().trim().max(30).optional(),
  teamName: z.string().trim().max(60).optional(),
  kitSize: z.string().trim().max(4).optional(),
  diet: z.string().trim().max(12).optional(),
});
export const rosterActionSchema = eventViewerSchema.extend({
  action: z.enum(['checkin', 'undo_checkin', 'excuse', 'restore', 'remove']),
  registrationId: z.string().uuid().optional(),
  code: z.string().trim().max(40).optional(),
}).refine(v => !!v.registrationId || !!v.code, { message: 'Choose a ticket.' });

/** Only people still coming hold a place; an excused attendee frees theirs. */
export function seatsTaken(rows: { guests: number; status: string }[]): number {
  return rows.filter(r => r.status === 'going').reduce((n, r) => n + r.guests, 0);
}

export function eventStatus(date: string, spots: number, taken: number, now: number, endsAt?: string): EventStatus {
  const phase = eventPhase(date, now, endsAt);
  if (phase === 'past') return 'ended';
  if (phase === 'live') return 'ongoing';
  const left = spots - taken;
  if (left <= 0) return 'full';
  return left <= FEW_SPOTS ? 'few' : 'open';
}
export const canRegister = (status: EventStatus) => status === 'open' || status === 'few';
/** A full event that has not started yet takes a queue instead of turning people away. */
export const canWaitlist = (status: EventStatus) => status === 'full';
/** Place in the queue in sign-up order, starting at 1; 0 when this key is not queued. Rows must already be in sign-up order. */
export function waitlistPosition(rows: { key: string; status: string }[], key: string): number {
  return rows.filter(r => r.status === 'waitlist').findIndex(r => r.key === key) + 1;
}
/** What a scanned QR or typed entry points at: a full ticket number (also inside a check-in link) or its last four characters. */
export function parseTicketInput(text: string): { code: string } | { tail: string } | null {
  const raw = text.trim();
  const linked = /[?&]checkin=([^&#\s]+)/i.exec(raw)?.[1];
  let value = linked ?? raw;
  try { value = decodeURIComponent(value); } catch { /* keep the raw text */ }
  value = value.toUpperCase().replace(/\s+/g, '');
  if (/^JIS-EVT-\d{8}-[A-Z0-9]{4}$/.test(value)) return { code: value };
  if (/^[A-Z0-9]{4}$/.test(value)) return { tail: value };
  return null;
}
/** The event group chat accepts messages until the event is over; after that it stays readable only. */
export const eventChatOpen = (date: string, now: number, endsAt?: string) => eventPhase(date, now, endsAt) !== 'past';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Ticket numbers read JIS-EVT-YYYYMMDD-XXXX; the day is the event day, or the sign-up day for sessions without a fixed date. */
export function ticketCode(eventDate: string, now: number, random: ArrayLike<number>): string {
  const at = Date.parse(eventDate);
  const d = new Date(Number.isNaN(at) ? now : at);
  const day = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const tail = Array.from({ length: 4 }, (_, i) => CODE_CHARS[(random[i] ?? 0) % CODE_CHARS.length]).join('');
  return `JIS-EVT-${day}-${tail}`;
}

/** The roster follows the identity in use: the host identity itself, a manager of the event's club, or JustIn Sports for the official pages it runs. */
export function canManageEvent(v: { actor: string; hostKey: string; hosted: boolean; clubManager: boolean; justinPage: boolean }): boolean {
  if (!v.actor) return false;
  if (v.hosted) return v.actor === v.hostKey || v.clubManager;
  return v.justinPage && v.actor === 'justin-sports';
}

/** Activities, tournaments, classes and programmes all open the same event page with sign-up. */
const catalogue = [...arenaEvents, ...programmeEvents];
export const eventKindLabel = (kind: string, zh: boolean) => ({ activity: zh ? '活动' : 'Activity', tournament: zh ? '赛事' : 'Tournament', class: zh ? '班课' : 'Class', programme: zh ? '课程项目' : 'Programme' } as Record<string, string>)[kind] ?? kind;
export const canOpenEvent = (e: { id: string; kind: string }) => ['activity', 'tournament', 'class', 'programme'].includes(e.kind) && !e.id.startsWith('draft-') && (e.id.startsWith('hosted-') || catalogue.some(x => x.id === e.id));
export const findCatalogueEvent = (id: string): ArenaEvent | undefined => catalogue.find(e => e.id === id && canOpenEvent(e));
export type EventView = ArenaEvent & { hostKey: string; clubId?: string; membersOnly: boolean; hosted: boolean };
export type Attendee = { key: string; name: string; avatar: string; guests: number; guest?: boolean };
/** Guest names live in the ticket's saved answers as guest_2, guest_3 … so no extra column is needed. */
/** Which registrant a partner's place belongs to (saved with the partner's own answers). */
export const partyOf = (fields: Record<string, string>) => fields['party'] ?? '';
export const guestKey = (place: number) => `guest_${place}`;
export const guestNamesOf = (fields: Record<string, string>, guests: number): string[] => Array.from({ length: Math.max(0, guests - 1) }, (_, i) => (fields[guestKey(i + 2)] ?? '').trim());
export type Ticket = { id: string; code: string; name: string; phone: string; note: string; guests: number; status: string; checkedInAt: string | null; fields: Record<string, string> };
export type RosterRow = Ticket & { key: string; avatar: string };
