import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { resolvePeople } from '@/lib/identity-display';
import { MAX_PARTY, canManageEvent, canRegister, canWaitlist, parseTicketInput, waitlistPosition, eventIdSchema, eventStatus, eventViewerSchema, registrationSchema, rosterActionSchema, seatsTaken, ticketCode, type EventView, type RosterRow, type Ticket } from '@/lib/event-registration';
import { cancellationLocked, needsApproval } from '@/lib/event-options';
import { dietOptions, kitNeedsDiet, entriesPerDivision, entryKeys, entrySize, kitNeedsSize, kitSizes, registrationClosed } from '@/lib/tournament-options';
import { eventStart } from '@/lib/club-schedule';
import { checkFields } from '@/lib/event-fields';
import { loadEvent, loadWall, publicEventClient } from '@/lib/event-registration.server';

const adminClient = async () => (await import('@/integrations/supabase/client.server')).supabaseAdmin;
type Row = { id: string; ticket_code: string; name: string; phone: string; note: string; guests: number; status: string; checked_in_at: string | null; custom_fields: unknown };
const ticket = (r: Row): Ticket => ({ id: r.id, code: r.ticket_code, name: r.name, phone: r.phone, note: r.note, guests: r.guests, status: r.status, checkedInAt: r.checked_in_at, fields: z.record(z.string(), z.string()).catch({}).parse(r.custom_fields) });
const COLS = 'id,ticket_code,name,phone,note,guests,status,checked_in_at,custom_fields';

/** What any visitor sees: the event (open events only) and its attendee wall. */
export const getEventPublic = createServerFn({ method: 'GET' }).inputValidator(i => z.object({ id: eventIdSchema }).parse(i)).handler(async ({ data }) => {
  const event = await loadEvent(publicEventClient(), data.id);
  if (!event) return { event: null, wall: [], taken: 0, waiting: 0 };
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

async function clubMember(context: Ctx, club: string, identity: string): Promise<boolean> {
  const [member, manager] = await Promise.all([context.supabase.rpc('is_club_member_as', { _club: club, _key: identity }), context.supabase.rpc('is_club_manager_as', { _club: club, _key: identity })]);
  return member.data === true || manager.data === true;
}
type Ctx = { supabase: Parameters<typeof loadEvent>[0]; userId: string };
async function actingOn(context: Ctx, id: string, identity: string) {
  const ok = await context.supabase.rpc('can_use_chat_identity', { identity_key: identity });
  if (ok.error || !ok.data) throw new Error('This identity is unavailable.');
  const event = await loadEvent(context.supabase, id);
  if (!event) return null;
  // Database access rules follow the account, so every identity of one account could read a members-only event. Check the acting identity itself.
  if (event.membersOnly && event.clubId && event.hostKey !== identity) {
    const [member, manager] = await Promise.all([
      context.supabase.rpc('is_club_member_as', { _club: event.clubId, _key: identity }),
      context.supabase.rpc('is_club_manager_as', { _club: event.clubId, _key: identity }),
    ]);
    if (member.data !== true && manager.data !== true) return null;
  }
  return event;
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
  if (!event) return { event: null, wall: [], taken: 0, waiting: 0, waitPosition: 0, chatId: null as string | null, mine: null, partners: [] as string[], manage: false, roster: [] as RosterRow[], prefill: { name: '', phone: '' } };
  const admin = await adminClient();
  const [wall, mine, manage, me, last, partnerRows] = await Promise.all([
    loadWall(admin, data.id),
    admin.from('event_registrations').select(COLS).eq('event_id', data.id).eq('attendee_key', data.identity).eq('user_id', context.userId).maybeSingle(),
    managerOf(context, event, data.identity),
    resolvePeople(context.supabase, [data.identity]),
    admin.from('event_registrations').select('phone').eq('attendee_key', data.identity).eq('user_id', context.userId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    admin.from('event_registrations').select('name').eq('event_id', data.id).eq('user_id', context.userId).eq('custom_fields->>party', data.identity).order('created_at', { ascending: true }),
  ]);
  let roster: RosterRow[] = [];
  let waitPosition = 0;
  if (mine.data?.status === 'waitlist') {
    const queue = await admin.from('event_registrations').select('attendee_key,status').eq('event_id', data.id).eq('status', 'waitlist').order('created_at', { ascending: true }).order('id', { ascending: true });
    waitPosition = waitlistPosition((queue.data ?? []).map(x => ({ key: x.attendee_key, status: x.status })), data.identity);
  }
  // The event group is for confirmed attendees and whoever runs the event; queued or cancelled people never get in.
  let chatId: string | null = null;
  if ((manage || mine.data?.status === 'going') && event.eventChat !== false) {
    const chat = await admin.rpc('ensure_event_chat', { _event: data.id, _title: event.title });
    if (chat.data) {
      if (manage) await admin.from('group_chat_members').upsert({ chat_id: chat.data, member_key: data.identity, user_id: context.userId, role: 'owner' }, { onConflict: 'chat_id,member_key', ignoreDuplicates: true });
      chatId = chat.data;
    }
  }
  if (manage) {
    const r = await admin.from('event_registrations').select(`${COLS},attendee_key`).eq('event_id', data.id).order('created_at', { ascending: true });
    const people = await resolvePeople(admin, (r.data ?? []).map(x => x.attendee_key));
    roster = (r.data ?? []).map(x => ({ ...ticket(x), key: x.attendee_key, avatar: people.get(x.attendee_key)?.avatar || '' }));
  }
  return { event, ...wall, waitPosition, chatId, mine: mine.data ? ticket(mine.data) : null, partners: (partnerRows.data ?? []).map(x => x.name), manage, roster, prefill: { name: me.get(data.identity)?.name ?? '', phone: last.data?.phone ?? '' } };
});

/** Sign up as the acting identity. Places and timing are re-checked here; the browser's view is never trusted. */
export const registerForEvent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => registrationSchema.parse(i)).handler(async ({ data, context }) => {
  const event = await actingOn(context, data.id, data.identity);
  if (!event) throw new Error('This event is not available.');
  const tour = event.kind === 'tournament' ? event.tournament : undefined;
  if (!tour && data.partners.length > MAX_PARTY - 1) throw new Error(`You can sign up at most ${MAX_PARTY - 1} other people.`);
  if (!tour && event.allowPlusOne === false && data.partners.length) throw new Error('The host has turned off +1 requests for this event.');
  if (needsApproval(event) && !(await managerOf(context, event, data.identity))) throw new Error('This event needs the host to approve each person. Approval requests are not open yet, so ask the host to invite you.');
  const extra = checkFields(event.sport, data.fields);
  if (!extra.ok) throw new Error(`Please complete: ${extra.field.en}.`);
  const admin = await adminClient();
  const rows = await admin.from('event_registrations').select('attendee_key,guests,status,custom_fields').eq('event_id', data.id);
  if (rows.error) throw new Error('Registration is temporarily unavailable.');
  if ((rows.data ?? []).some(r => r.attendee_key === data.identity)) throw new Error('You are already registered for this event.');
  const taken = seatsTaken(rows.data ?? []);
  const status = eventStatus(event.date, event.spots, taken, Date.now(), event.endsAt);
  const queued = canWaitlist(status);
  if (!canRegister(status) && !queued) throw new Error('Registration for this event has closed.');
  if (queued && data.partners.length) throw new Error('The waitlist takes one place at a time. Join on your own first.');
  // Tournament entry: the division decides who has to sign up together, how many entries fit and who may enter.
  const entry: Record<string, string> = {};
  if (tour) {
    if (registrationClosed(tour, Date.now())) throw new Error('Registration for this tournament has closed.');
    const division = tour.divisions.find(d => d.id === data.division);
    if (!division) throw new Error('Choose a division to enter.');
    if (queued) throw new Error('This tournament is full.');
    if (division.clubOnly && event.clubId && !(await clubMember(context, event.clubId, data.identity))) throw new Error('This division is for club members only.');
    if (data.partners.length !== entrySize(division) - 1) throw new Error(`This division needs ${entrySize(division)} ${entrySize(division) === 1 ? 'person' : 'people'} on one entry.`);
    if (division.entry === 'team' && !data.teamName) throw new Error('Enter a team name.');
    if (kitNeedsSize(tour) && !kitSizes.includes(data.kitSize ?? '')) throw new Error('Choose your kit size.');
    if (kitNeedsDiet(tour) && !dietOptions.some(x => x.id === data.diet)) throw new Error('Choose your meal preference.');
    const used = entriesPerDivision((rows.data ?? []).map(r => ({ status: r.status, fields: (typeof r.custom_fields === 'object' && r.custom_fields ? r.custom_fields : {}) as Record<string, string> })));
    if ((used[division.id] ?? 0) >= division.max) throw new Error('This division is full.');
    entry[entryKeys.division] = division.id;
    if (data.teamName) entry[entryKeys.team] = data.teamName;
    if (data.kitSize) entry[entryKeys.size] = data.kitSize;
    if (data.diet) entry[entryKeys.diet] = data.diet;
  }
  const places = 1 + data.partners.length;
  if (!queued && places > event.spots - taken) throw new Error(`Only ${event.spots - taken} place(s) left.`);
  const picked = data.partners.flatMap(p => p.userKey ? [p.userKey] : []);
  if (picked.includes(data.identity) || new Set(picked).size !== picked.length) throw new Error('Each person can only be added once.');
  if (picked.some(k => (rows.data ?? []).some(r => r.attendee_key === k))) throw new Error('A member you added is already registered for this event.');
  const known = picked.length ? await resolvePeople(admin, picked) : new Map<string, { name: string }>();
  if (picked.some(k => !known.get(k)?.name)) throw new Error('A member you added could not be found.');
  const stamp = Date.now();
  const code = () => ticketCode(event.date, stamp, crypto.getRandomValues(new Uint8Array(4)));
  const hostKey = event.hosted ? '' : event.hostKey;
  const partnerRows = data.partners.map((p, i) => {
    const mine = checkFields(event.sport, p.fields, true);
    return {
      event_id: data.id, attendee_key: p.userKey ?? `${data.identity}#p${i + 1}`, user_id: context.userId, host_key: hostKey,
      name: p.name || (p.userKey ? known.get(p.userKey)?.name : '') || `${data.name} +${i + 1}`, phone: p.phone, note: '', guests: 1,
      custom_fields: { ...(mine.ok ? mine.values : {}), ...(entry[entryKeys.division] ? { [entryKeys.division]: entry[entryKeys.division] } : {}), party: data.identity }, ticket_code: code(),
    };
  });
  const r = await admin.from('event_registrations').insert([{
    event_id: data.id, attendee_key: data.identity, user_id: context.userId, host_key: hostKey,
    name: data.name, phone: data.phone, note: data.note, guests: 1, custom_fields: { ...extra.values, ...entry }, ticket_code: code(), status: queued ? 'waitlist' : 'going',
  }, ...partnerRows]).select('id,ticket_code,name,phone,note,guests,status,checked_in_at,custom_fields,attendee_key');
  if (r.error) throw new Error(r.error.code === '23505' ? 'You or someone you added is already registered for this event.' : 'Your registration could not be saved. Please try again.');
  const main = r.data.find(x => x.attendee_key === data.identity);
  if (!main) throw new Error('Your registration could not be saved. Please try again.');
  return ticket(main);
});

export const cancelRegistration = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => eventViewerSchema.parse(i)).handler(async ({ data, context }) => {
  const event = await actingOn(context, data.id, data.identity);
  if (event && cancellationLocked(eventStart(event.date), Date.now(), event.cancelFreeze)) throw new Error(`Cancellation is frozen ${event.cancelFreeze} hours before the start. Please contact the host.`);
  const admin = await adminClient();
  const r = await admin.from('event_registrations').delete().eq('event_id', data.id).eq('attendee_key', data.identity).eq('user_id', context.userId).select('id');
  if (r.error || !r.data.length) throw new Error('Your registration could not be cancelled.');
  await admin.from('event_registrations').delete().eq('event_id', data.id).eq('user_id', context.userId).eq('custom_fields->>party', data.identity);
  // The freed place goes to the front of the queue straight away.
  if (event) await admin.rpc('promote_event_waitlist', { _event: data.id, _spots: event.spots });
  return { success: true };
});

/** Roster actions for whoever runs the event: check in (by row or scanned ticket number), excuse, restore or remove. */
export const manageRegistration = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => rosterActionSchema.parse(i)).handler(async ({ data, context }) => {
  const event = await actingOn(context, data.id, data.identity);
  if (!event || !(await managerOf(context, event, data.identity))) throw new Error('Only the event host can manage attendees.');
  const admin = await adminClient();
  const scanned = data.registrationId ? null : parseTicketInput(data.code ?? '');
  if (!data.registrationId && !scanned) throw new Error('This is not a valid ticket number.');
  const base = admin.from('event_registrations').select('id,name,status,guests,checked_in_at').eq('event_id', data.id);
  const found = await (data.registrationId ? base.eq('id', data.registrationId) : scanned && 'code' in scanned ? base.eq('ticket_code', scanned.code) : base.like('ticket_code', `%-${scanned?.tail ?? ''}`)).limit(2);
  const row = found.data?.[0];
  if (found.error || !row) throw new Error(data.registrationId ? 'The attendee could not be updated.' : 'This ticket does not belong to this event.');
  if ((found.data ?? []).length > 1) throw new Error('More than one ticket ends with these characters. Enter the full ticket number.');
  const one = () => admin.from('event_registrations');
  let already = false;
  let failed = false;
  if (data.action === 'checkin') {
    if (row.status === 'waitlist') throw new Error(`${row.name} is on the waitlist and has no place yet.`);
    if (row.status !== 'going') throw new Error(`${row.name} is marked on leave. Restore the place first.`);
    if (row.checked_in_at) already = true;
    else failed = !!(await one().update({ checked_in_at: new Date().toISOString() }).eq('id', row.id)).error;
  } else if (data.action === 'undo_checkin') {
    failed = !!(await one().update({ checked_in_at: null }).eq('id', row.id)).error;
  } else if (data.action === 'excuse') {
    failed = !!(await one().update({ status: 'excused', checked_in_at: null }).eq('id', row.id)).error;
  } else if (data.action === 'restore') {
    if (row.status === 'excused') {
      // A place given to someone else while this person was on leave cannot be handed out twice.
      const going = await admin.from('event_registrations').select('guests,status').eq('event_id', data.id).eq('status', 'going');
      if (going.error || seatsTaken(going.data ?? []) + row.guests > event.spots) throw new Error('The event is full, so this place cannot be restored.');
      failed = !!(await one().update({ status: 'going' }).eq('id', row.id)).error;
    }
  } else {
    failed = !!(await one().delete().eq('id', row.id)).error;
  }
  if (failed) throw new Error('The attendee could not be updated.');
  if (data.action === 'excuse' || data.action === 'remove') await admin.rpc('promote_event_waitlist', { _event: data.id, _spots: event.spots });
  return { name: row.name, already };
});

/** Events a profile has signed up for, honouring that profile's Sessions privacy setting. */
export const listProfileSessions = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => z.object({ profileKey: z.string().trim().min(1).max(100) }).parse(i)).handler(async ({ data, context }): Promise<string[]> => {
  const ok = await context.supabase.rpc('can_view_profile_list', { _profile: data.profileKey, _list: 'sessions' });
  if (ok.error || !ok.data) return [];
  const admin = await adminClient();
  const r = await admin.from('event_registrations').select('event_id').eq('attendee_key', data.profileKey).eq('status', 'going').order('created_at', { ascending: false }).limit(200);
  return (r.data ?? []).map(x => x.event_id);
});

/** Who has entered each division, for the Participants tab. Names only; a pair or team shows once under its division. */
export const listTournamentEntrants = createServerFn({ method: 'GET' }).inputValidator(i => z.object({ id: eventIdSchema }).parse(i)).handler(async ({ data }) => {
  const admin = await adminClient();
  const r = await admin.from('event_registrations').select('attendee_key,name,status,custom_fields').eq('event_id', data.id).eq('status', 'going').order('created_at', { ascending: true });
  if (r.error) return [] as { division: string; label: string; members: string[] }[];
  const rows = (r.data ?? []).map(x => ({ key: x.attendee_key, name: x.name, f: (typeof x.custom_fields === 'object' && x.custom_fields ? x.custom_fields : {}) as Record<string, string> }));
  return rows.filter(x => x.f[entryKeys.division] && !x.f['party']).map(x => ({
    division: x.f[entryKeys.division] as string,
    label: x.f[entryKeys.team] || x.name,
    members: [x.name, ...rows.filter(p => p.f['party'] === x.key).map(p => p.name)],
  }));
});
