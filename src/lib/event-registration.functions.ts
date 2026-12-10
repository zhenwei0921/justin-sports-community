import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { resolvePeople } from '@/lib/identity-display';
import { canManageEvent, canRegister, eventIdSchema, eventStatus, eventViewerSchema, guestKey, registrationSchema, rosterActionSchema, seatsTaken, ticketCode, type EventView, type RosterRow, type Ticket } from '@/lib/event-registration';
import { checkFields } from '@/lib/event-fields';
import { loadEvent, loadWall, publicEventClient } from '@/lib/event-registration.server';

const adminClient = async () => (await import('@/integrations/supabase/client.server')).supabaseAdmin;
type Row = { id: string; ticket_code: string; name: string; phone: string; note: string; guests: number; status: string; checked_in_at: string | null; custom_fields: unknown };
const ticket = (r: Row): Ticket => ({ id: r.id, code: r.ticket_code, name: r.name, phone: r.phone, note: r.note, guests: r.guests, status: r.status, checkedInAt: r.checked_in_at, fields: z.record(z.string(), z.string()).catch({}).parse(r.custom_fields) });
const COLS = 'id,ticket_code,name,phone,note,guests,status,checked_in_at,custom_fields';

/** What any visitor sees: the event (open events only) and its attendee wall. */
export const getEventPublic = createServerFn({ method: 'GET' }).inputValidator(i => z.object({ id: eventIdSchema }).parse(i)).handler(async ({ data }) => {
  const event = await loadEvent(publicEventClient(), data.id);
  if (!event) return { event: null, wall: [], taken: 0 };
  return { event, ...(await loadWall(await adminClient(), data.id)) };
});

/** Places taken per event, for lists such as Arena. Counts only. */
export const listEventSeatCounts = createServerFn({ method: 'GET' }).handler(async (): Promise<Record<string, number>> => {
  const admin = await adminClient();
  const r = await admin.from('event_registrations').select('event_id,guests').eq('status', 'going').limit(5000);
  if (r.error) return {};
  const counts: Record<string, number> = {};
  for (const row of r.data ?? []) counts[row.event_id] = (counts[row.event_id] ?? 0) + row.guests;
  return counts;
});

type Ctx = { supabase: Parameters<typeof loadEvent>[0]; userId: string };
async function actingOn(context: Ctx, id: string, identity: string) {
  const ok = await context.supabase.rpc('can_use_chat_identity', { identity_key: identity });
  if (ok.error || !ok.data) throw new Error('This identity is unavailable.');
  return loadEvent(context.supabase, id);
}
async function managerOf(context: Ctx, event: EventView, actor: string) {
  const admin = await adminClient();
  const [club, page] = await Promise.all([
    event.hosted && event.clubId ? context.supabase.rpc('is_club_manager_as', { _club: event.clubId, _key: actor }) : Promise.resolve({ data: false }),
    !event.hosted && event.hostKey ? admin.rpc('is_justin_managed_page', { page_key: event.hostKey }) : Promise.resolve({ data: false }),
  ]);
  return canManageEvent({ actor, hostKey: event.hostKey, hosted: event.hosted, clubManager: club.data === true, justinPage: page.data === true });
}

/** The event as the acting identity sees it: its own ticket, and the roster when that identity runs the event. */
export const getEventViewer = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => eventViewerSchema.parse(i)).handler(async ({ data, context }) => {
  const event = await actingOn(context, data.id, data.identity);
  if (!event) return { event: null, wall: [], taken: 0, mine: null, manage: false, roster: [] as RosterRow[], prefill: { name: '', phone: '' } };
  const admin = await adminClient();
  const [wall, mine, manage, me, last] = await Promise.all([
    loadWall(admin, data.id),
    admin.from('event_registrations').select(COLS).eq('event_id', data.id).eq('attendee_key', data.identity).eq('user_id', context.userId).maybeSingle(),
    managerOf(context, event, data.identity),
    resolvePeople(context.supabase, [data.identity]),
    admin.from('event_registrations').select('phone').eq('attendee_key', data.identity).eq('user_id', context.userId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  let roster: RosterRow[] = [];
  if (manage) {
    const r = await admin.from('event_registrations').select(`${COLS},attendee_key`).eq('event_id', data.id).order('created_at', { ascending: true });
    const people = await resolvePeople(admin, (r.data ?? []).map(x => x.attendee_key));
    roster = (r.data ?? []).map(x => ({ ...ticket(x), key: x.attendee_key, avatar: people.get(x.attendee_key)?.avatar || '' }));
  }
  return { event, ...wall, mine: mine.data ? ticket(mine.data) : null, manage, roster, prefill: { name: me.get(data.identity)?.name ?? '', phone: last.data?.phone ?? '' } };
});

/** Sign up as the acting identity. Places and timing are re-checked here; the browser's view is never trusted. */
export const registerForEvent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => registrationSchema.parse(i)).handler(async ({ data, context }) => {
  const event = await actingOn(context, data.id, data.identity);
  if (!event) throw new Error('This event is not available.');
  const extra = checkFields(event.sport, data.fields);
  if (!extra.ok) throw new Error(`Please complete: ${extra.field.en}.`);
  const admin = await adminClient();
  const rows = await admin.from('event_registrations').select('attendee_key,guests,status').eq('event_id', data.id);
  if (rows.error) throw new Error('Registration is temporarily unavailable.');
  if ((rows.data ?? []).some(r => r.attendee_key === data.identity)) throw new Error('You are already registered for this event.');
  const taken = seatsTaken(rows.data ?? []);
  const status = eventStatus(event.date, event.spots, taken, Date.now(), event.endsAt);
  if (!canRegister(status)) throw new Error(status === 'full' ? 'This event is full.' : 'Registration for this event has closed.');
  if (data.guests > event.spots - taken) throw new Error(`Only ${event.spots - taken} place(s) left.`);
  const r = await admin.from('event_registrations').insert({
    event_id: data.id, attendee_key: data.identity, user_id: context.userId, host_key: event.hosted ? '' : event.hostKey,
    name: data.name, phone: data.phone, note: data.note, guests: data.guests, custom_fields: { ...extra.values, ...Object.fromEntries(data.guestNames.slice(0, data.guests - 1).map((n, i) => [guestKey(i + 2), n]).filter(([, n]) => n)) },
    ticket_code: ticketCode(event.date, Date.now(), crypto.getRandomValues(new Uint8Array(4))),
  }).select(COLS).single();
  if (r.error) throw new Error(r.error.code === '23505' ? 'You are already registered for this event.' : 'Your registration could not be saved. Please try again.');
  return ticket(r.data);
});

export const cancelRegistration = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => eventViewerSchema.parse(i)).handler(async ({ data, context }) => {
  await actingOn(context, data.id, data.identity);
  const admin = await adminClient();
  const r = await admin.from('event_registrations').delete().eq('event_id', data.id).eq('attendee_key', data.identity).eq('user_id', context.userId).select('id');
  if (r.error || !r.data.length) throw new Error('Your registration could not be cancelled.');
  return { success: true };
});

/** Roster actions for whoever runs the event: check in (by row or scanned ticket number), excuse, restore or remove. */
export const manageRegistration = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => rosterActionSchema.parse(i)).handler(async ({ data, context }) => {
  const event = await actingOn(context, data.id, data.identity);
  if (!event || !(await managerOf(context, event, data.identity))) throw new Error('Only the event host can manage attendees.');
  const admin = await adminClient();
  const pick = <T extends { eq: (c: string, v: string) => T }>(q: T) => data.registrationId ? q.eq('id', data.registrationId) : q.eq('ticket_code', data.code ?? '');
  const r = data.action === 'remove'
    ? await pick(admin.from('event_registrations').delete().eq('event_id', data.id)).select('name')
    : await pick(admin.from('event_registrations').update(
      data.action === 'checkin' ? { checked_in_at: new Date().toISOString(), status: 'going' }
        : data.action === 'undo_checkin' ? { checked_in_at: null }
          : data.action === 'excuse' ? { status: 'excused', checked_in_at: null } : { status: 'going' }).eq('event_id', data.id)).select('name');
  if (r.error || !r.data.length) throw new Error(data.code ? 'This ticket does not belong to this event.' : 'The attendee could not be updated.');
  return { name: r.data[0]?.name ?? '' };
});

/** Events a profile has signed up for, honouring that profile's Sessions privacy setting. */
export const listProfileSessions = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => z.object({ profileKey: z.string().trim().min(1).max(100) }).parse(i)).handler(async ({ data, context }): Promise<string[]> => {
  const ok = await context.supabase.rpc('can_view_profile_list', { _profile: data.profileKey, _list: 'sessions' });
  if (ok.error || !ok.data) return [];
  const admin = await adminClient();
  const r = await admin.from('event_registrations').select('event_id').eq('attendee_key', data.profileKey).eq('status', 'going').order('created_at', { ascending: false }).limit(200);
  return (r.data ?? []).map(x => x.event_id);
});
