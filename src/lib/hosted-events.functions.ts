import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { hostedEventSchema } from '@/lib/phase-two';
import { resolvePeople } from '@/lib/identity-display';
import { isMemberClubId } from '@/lib/member-clubs';
import { findMerchant } from '@/lib/catalog';
import { endFromDuration, repeatDates } from '@/lib/event-options';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import type { ArenaEvent } from '@/lib/catalog';
import { clubIdSchema, canHostClubEvent, canSeeClubEvent, hostedEventId, isPublicClubEvent } from '@/lib/club-chat';

export type HostedEvent = ArenaEvent & { hostKey: string; clubId?: string; membersOnly?: boolean; canEdit?: boolean };
const clubOf = (row: { host_key: string; club_id: string | null }) => row.club_id ?? ((isMemberClubId(row.host_key) || findMerchant(row.host_key)) ? row.host_key : null);

function publicClient() {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Events are temporarily unavailable.');
  return createClient(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
}

/** Cloud-published Arena events (open only; members-only club events never enter this public feed); invalid stored rows are skipped rather than shown. */
export const listHostedEvents = createServerFn({ method: 'GET' }).handler(async (): Promise<HostedEvent[]> => {
  const client = publicClient();
  const r = await client.from('hosted_events').select('id,host_key,details,club_id,members_only').eq('published', true).order('created_at', { ascending: false }).limit(200);
  if (r.error) throw new Error('Events could not be loaded.');
  const rows = (r.data ?? []).filter(row => isPublicClubEvent(row.members_only));
  const people = await resolvePeople(client, rows.map(r => r.host_key));
  return rows.flatMap(row => {
    const v = hostedEventSchema.safeParse(row.details);
    return v.success ? [{ ...v.data, id: `hosted-${row.id}`, hostKey: row.host_key, host: people.get(row.host_key)?.name || v.data.host, hostAvatar: people.get(row.host_key)?.avatar || '', ...(clubOf(row) ? { merchantId: clubOf(row)!, clubId: clubOf(row)! } : {}) }] : [];
  });
});


type EventInput = z.output<typeof hostedEventSchema>;
type Row = { owner_id: string; host_key: string; club_id?: string; members_only?: boolean; details: EventInput };
/**
 * After the first row of an event is saved: weekly repeat copies, and the host's own place when the host plays too.
 * Best effort: the event itself is already published, so a failure here never undoes it.
 */
async function finishCreate(db: SupabaseClient<Database>, base: Row, firstId: string, identity: string, userId: string) {
  const ids = [firstId];
  try {
    const copies = repeatDates(base.details.date, base.details.repeat).map(date => ({ ...base, details: { ...base.details, date, endsAt: endFromDuration(date, base.details.duration) || undefined, repeat: 'none' as const } }));
    if (copies.length) { const r = await db.from('hosted_events').insert(copies as never).select('id'); ids.push(...(r.data ?? []).map(x => x.id)); }
    if (base.details.hostRole === 'only') return;
    const { ticketCode } = await import('@/lib/event-registration');   // loaded lazily: that module imports the event catalogue, which imports this file
    const admin = (await import('@/integrations/supabase/client.server')).supabaseAdmin;
    const name = (await resolvePeople(admin, [identity])).get(identity)?.name ?? base.details.host;
    const stamp = Date.now();
    const rows = ids.map(id => { const d = id === firstId ? base.details.date : (copies[ids.indexOf(id) - 1]?.details.date ?? base.details.date); return ({ event_id: `hosted-${id}`, attendee_key: identity, user_id: userId, host_key: '', name, phone: '', note: '', guests: 1, custom_fields: {}, ticket_code: ticketCode(d, stamp, crypto.getRandomValues(new Uint8Array(4))), status: 'going' }); });
    await admin.from('event_registrations').insert(rows);
  } catch (error) { console.error('finishCreate failed', error); }
}

export const publishHostedEvent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ identity: z.string().trim().min(1).max(100), event: z.unknown() }).transform(v => ({ identity: v.identity, event: hostedEventSchema.parse(v.event) })).parse(i))
  .handler(async ({ data, context }) => {
    const allowed = await context.supabase.rpc('can_use_chat_identity', { identity_key: data.identity });
    if (allowed.error || !allowed.data) throw new Error('You cannot host as this identity.');
    const people = await resolvePeople(context.supabase, [data.identity]);
    const event = { ...data.event, host: people.get(data.identity)?.name || data.event.host };
    const row = { owner_id: context.userId, host_key: data.identity, details: event };
    const r = await context.supabase.from('hosted_events').insert(row).select('id').single();
    if (r.error) throw new Error('Your event could not be published. Please try again.');
    await finishCreate(context.supabase, row, r.data.id, data.identity, context.userId);
    return { id: `hosted-${r.data.id}` };
  });

/** Every event the signed-in account hosted, including unpublished ones, for its management views. */
export const listMyHostedEvents = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const r = await context.supabase.from('hosted_events').select('id,host_key,details,published').eq('owner_id', context.userId).order('created_at', { ascending: false });
  if (r.error) throw new Error('Events could not be loaded.');
  return (r.data ?? []).flatMap(row => { const v = hostedEventSchema.safeParse(row.details); return v.success ? [{ ...v.data, id: `hosted-${row.id}`, hostKey: row.host_key, published: row.published }] : []; });
});

export const manageHostedEvent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().regex(/^hosted-[0-9a-f-]{36}$/), action: z.enum(['publish', 'unpublish', 'remove']) }).parse(i))
  .handler(async ({ data, context }) => {
    const rowId = data.id.slice('hosted-'.length);
    const r = data.action === 'remove'
      ? await context.supabase.from('hosted_events').delete().eq('id', rowId).eq('owner_id', context.userId).select('id').single()
      : await context.supabase.from('hosted_events').update({ published: data.action === 'publish' }).eq('id', rowId).eq('owner_id', context.userId).select('id').single();
    if (r.error) throw new Error('You cannot change this event.');
    return { success: true };
  });

/**
 * Members-only events across the whole site for the acting identity: the clubs it belongs to or manages, plus events it hosts itself.
 * Membership is checked per identity (never per account), so Zhen Wei, JustIn Sports and Lin Yu each see only their own clubs' events.
 */
export const listMyMembersOnlyEvents = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ identity: z.string().trim().min(1).max(100) }).parse(i))
  .handler(async ({ data, context }): Promise<HostedEvent[]> => {
    const db = context.supabase;
    const ok = await db.rpc('can_use_chat_identity', { identity_key: data.identity });
    if (ok.error || !ok.data) throw new Error('This identity is unavailable.');
    const r = await db.from('hosted_events').select('id,owner_id,host_key,details,club_id,members_only').eq('published', true).eq('members_only', true).order('created_at', { ascending: false }).limit(200);
    if (r.error) throw new Error('Events could not be loaded.');
    const rows = (r.data ?? []).filter(row => clubOf(row));
    const clubs = [...new Set(rows.map(row => clubOf(row)!))];
    const access = new Map<string, { member: boolean; manager: boolean }>(await Promise.all(clubs.map(async (club): Promise<[string, { member: boolean; manager: boolean }]> => {
      const [member, manager] = await Promise.all([db.rpc('is_club_member_as', { _club: club, _key: data.identity }), db.rpc('is_club_manager_as', { _club: club, _key: data.identity })]);
      return [club, { member: member.data === true, manager: manager.data === true }];
    })));
    const people = await resolvePeople(db, rows.map(row => row.host_key));
    return rows.flatMap((row): HostedEvent[] => {
      const club = clubOf(row)!; const v = hostedEventSchema.safeParse(row.details); const a = access.get(club);
      const host = row.owner_id === context.userId && row.host_key === data.identity;
      if (!v.success || !canSeeClubEvent(row.members_only, { member: a?.member === true, manager: a?.manager === true, host })) return [];
      return [{ ...v.data, id: `hosted-${row.id}`, hostKey: row.host_key, host: people.get(row.host_key)?.name || v.data.host, hostAvatar: people.get(row.host_key)?.avatar || '', merchantId: club, clubId: club, membersOnly: true }];
    });
  });

/** A club's events as the acting identity sees them: members-only ones need membership, management or authorship. */
export const listClubEvents = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubIdSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase;
  const ok = await db.rpc('can_use_chat_identity', { identity_key: data.identity });
  if (ok.error || !ok.data) throw new Error('This identity is unavailable.');
  const [rows, manager, member, settings] = await Promise.all([
    db.from('hosted_events').select('id,owner_id,host_key,details,club_id,members_only').eq('published', true).or(`club_id.eq.${data.clubId},host_key.eq.${data.clubId}`).order('created_at', { ascending: false }).limit(200),
    db.rpc('is_club_manager_as', { _club: data.clubId, _key: data.identity }),
    db.rpc('is_club_member_as', { _club: data.clubId, _key: data.identity }),
    db.from('club_settings').select('members_can_host').eq('club_id', data.clubId).maybeSingle(),
  ]);
  if (rows.error) throw new Error('Events could not be loaded.');
  const isManager = manager.data === true, isMember = member.data === true;
  const people = await resolvePeople(db, (rows.data ?? []).map(r => r.host_key));
  const events = (rows.data ?? []).flatMap((row): HostedEvent[] => {
    const v = hostedEventSchema.safeParse(row.details);
    // Authorship is per identity: another identity of the same account is not the host.
    const host = row.owner_id === context.userId && row.host_key === data.identity;
    if (!v.success || !canSeeClubEvent(row.members_only, { member: isMember, manager: isManager, host })) return [];
    return [{ ...v.data, id: `hosted-${row.id}`, hostKey: row.host_key, host: people.get(row.host_key)?.name || v.data.host, hostAvatar: people.get(row.host_key)?.avatar || '', merchantId: data.clubId, clubId: data.clubId, membersOnly: row.members_only, canEdit: host || (isManager && row.club_id === data.clubId) }];
  });
  return { events, canHost: canHostClubEvent(isManager, isMember, settings.data?.members_can_host ?? false) };
});

/** Create or edit a club event; visibility (open or members-only) is stored with the event and enforced by the database. */
export const saveClubEvent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => clubIdSchema.extend({ id: hostedEventId.optional(), membersOnly: z.boolean(), event: z.unknown() }).transform(v => ({ ...v, event: hostedEventSchema.parse(v.event) })).parse(i))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const ok = await db.rpc('can_use_chat_identity', { identity_key: data.identity });
    if (ok.error || !ok.data) throw new Error('This identity is unavailable.');
    const [manager, member, settings] = await Promise.all([
      db.rpc('is_club_manager_as', { _club: data.clubId, _key: data.identity }),
      db.rpc('is_club_member_as', { _club: data.clubId, _key: data.identity }),
      db.from('club_settings').select('members_can_host').eq('club_id', data.clubId).maybeSingle(),
    ]);
    const isManager = manager.data === true;
    if (data.id) {
      const rowId = data.id.slice('hosted-'.length);
      const cur = await db.from('hosted_events').select('owner_id,host_key,club_id,details').eq('id', rowId).maybeSingle();
      if (!cur.data || (cur.data.club_id ?? cur.data.host_key) !== data.clubId) throw new Error('This event could not be found.');
      if (cur.data.owner_id !== context.userId && !isManager) throw new Error('Only the host or a club manager can edit this event.');
      const prev = hostedEventSchema.safeParse(cur.data.details);
      const r = await db.from('hosted_events').update({ details: { ...data.event, host: prev.success ? prev.data.host : data.event.host }, club_id: data.clubId, members_only: data.membersOnly }).eq('id', rowId).select('id').single();
      if (r.error) throw new Error('Your changes could not be saved. Please try again.');
      return { id: data.id };
    }
    if (!canHostClubEvent(isManager, member.data === true, settings.data?.members_can_host ?? false)) throw new Error('Only club managers can host events in this community.');
    const people = await resolvePeople(db, [data.identity]);
    const row = { owner_id: context.userId, host_key: data.identity, club_id: data.clubId, members_only: data.membersOnly, details: { ...data.event, host: people.get(data.identity)?.name || data.event.host } };
    const r = await db.from('hosted_events').insert(row).select('id').single();
    if (r.error) throw new Error('Your event could not be published. Please try again.');
    await finishCreate(db, row, r.data.id, data.identity, context.userId);
    return { id: `hosted-${r.data.id}` };
  });

export const removeClubEvent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(i => clubIdSchema.extend({ id: hostedEventId }).parse(i))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const ok = await db.rpc('can_use_chat_identity', { identity_key: data.identity });
    if (ok.error || !ok.data) throw new Error('This identity is unavailable.');
    const rowId = data.id.slice('hosted-'.length);
    const [cur, manager] = await Promise.all([db.from('hosted_events').select('owner_id,host_key,club_id').eq('id', rowId).maybeSingle(), db.rpc('is_club_manager_as', { _club: data.clubId, _key: data.identity })]);
    if (!cur.data || (cur.data.club_id ?? cur.data.host_key) !== data.clubId || (cur.data.owner_id !== context.userId && manager.data !== true)) throw new Error('You cannot remove this event.');
    const r = await db.from('hosted_events').delete().eq('id', rowId).select('id').single();
    if (r.error) throw new Error('You cannot remove this event.');
    return { ok: true };
  });
