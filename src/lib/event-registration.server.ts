import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { findMerchant } from '@/lib/catalog';
import { hostedEventId } from '@/lib/club-chat';
import { isMemberClubId } from '@/lib/member-clubs';
import { hostedEventSchema } from '@/lib/phase-two';
import { resolvePeople } from '@/lib/identity-display';
import { findCatalogueEvent, guestKey, seatsTaken, type Attendee, type EventView } from '@/lib/event-registration';

type Db = SupabaseClient<Database>;

export function publicEventClient(): Db {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Events are temporarily unavailable.');
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
}

/** The event as this client may see it: members-only club events stay hidden unless the database lets the caller read them. */
export async function loadEvent(client: Db, id: string): Promise<EventView | null> {
  if (id.startsWith('hosted-')) {
    if (!hostedEventId.safeParse(id).success) return null;
    const r = await client.from('hosted_events').select('host_key,details,club_id,members_only').eq('id', id.slice('hosted-'.length)).eq('published', true).maybeSingle();
    const v = r.data ? hostedEventSchema.safeParse(r.data.details) : null;
    if (!r.data || !v?.success) return null;
    const club = r.data.club_id ?? ((isMemberClubId(r.data.host_key) || findMerchant(r.data.host_key)) ? r.data.host_key : null);
    const host = (await resolvePeople(client, [r.data.host_key])).get(r.data.host_key);
    return { ...v.data, id, hostKey: r.data.host_key, host: host?.name || v.data.host, hostAvatar: host?.avatar || '', membersOnly: r.data.members_only, hosted: true, ...(club ? { clubId: club, merchantId: club } : {}) };
  }
  const e = findCatalogueEvent(id);
  if (!e) return null;
  const host = e.merchantId ? (await resolvePeople(client, [e.merchantId])).get(e.merchantId) : undefined;
  return { ...e, hostKey: e.merchantId ?? '', host: host?.name || e.host || findMerchant(e.merchantId ?? '')?.name || '', hostAvatar: host?.avatar || '', membersOnly: false, hosted: false, ...(e.merchantId ? { clubId: e.merchantId } : {}) };
}

/** Public attendee wall: display name and photo only, in sign-up order. Phone numbers and notes never leave the roster. */
export async function loadWall(admin: Db, id: string): Promise<{ wall: Attendee[]; taken: number; waiting: number }> {
  const r = await admin.from('event_registrations').select('attendee_key,name,guests,status,custom_fields').eq('event_id', id).order('created_at', { ascending: true });
  if (r.error) throw new Error('Attendees could not be loaded.');
  const going = (r.data ?? []).filter(x => x.status === 'going');
  const people = await resolvePeople(admin, going.map(x => x.attendee_key));
  return { taken: seatsTaken(going), waiting: (r.data ?? []).filter(x => x.status === 'waitlist').length, wall: going.flatMap(x => {
    const synthetic = x.attendee_key.includes('#');
    const owner = synthetic ? x.name : people.get(x.attendee_key)?.name || x.name || 'Member';
    const saved = typeof x.custom_fields === 'object' && x.custom_fields ? x.custom_fields as Record<string, unknown> : {};
    // Older sign-ups saved extra places as a count (and maybe names); each still shows as its own person.
    const legacy = Array.from({ length: Math.max(0, x.guests - 1) }, (_, i) => { const n = saved[guestKey(i + 2)]; return { key: `${x.attendee_key}#${i + 2}`, name: typeof n === 'string' && n.trim() ? n.trim() : `${owner} +${i + 1}`, avatar: '', guests: 1, guest: true }; });
    return [{ key: x.attendee_key, name: owner, avatar: synthetic ? '' : people.get(x.attendee_key)?.avatar || '', guests: 1, ...(synthetic ? { guest: true } : {}) }, ...legacy];
  }) };
}
