import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { hostedEventSchema } from '@/lib/phase-two';
import { resolvePeople } from '@/lib/identity-display';
import { isMemberClubId } from '@/lib/member-clubs';
import { findMerchant } from '@/lib/catalog';
import type { ArenaEvent } from '@/lib/catalog';

export type HostedEvent = ArenaEvent & { hostKey: string };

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

/** Cloud-published Arena events; invalid stored rows are skipped rather than shown. */
export const listHostedEvents = createServerFn({ method: 'GET' }).handler(async (): Promise<HostedEvent[]> => {
  const client = publicClient();
  const r = await client.from('hosted_events').select('id,host_key,details').eq('published', true).order('created_at', { ascending: false }).limit(200);
  if (r.error) throw new Error('Events could not be loaded.');
  const people = await resolvePeople(client, (r.data ?? []).map(r => r.host_key));
  return (r.data ?? []).flatMap(row => {
    const v = hostedEventSchema.safeParse(row.details);
    return v.success ? [{ ...v.data, id: `hosted-${row.id}`, hostKey: row.host_key, host: people.get(row.host_key)?.name || v.data.host, hostAvatar: people.get(row.host_key)?.avatar || '', ...((isMemberClubId(row.host_key) || findMerchant(row.host_key)) ? { merchantId: row.host_key } : {}) }] : [];
  });
});

export const publishHostedEvent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ identity: z.string().trim().min(1).max(100), event: z.unknown() }).transform(v => ({ identity: v.identity, event: hostedEventSchema.parse(v.event) })).parse(i))
  .handler(async ({ data, context }) => {
    const allowed = await context.supabase.rpc('can_use_chat_identity', { identity_key: data.identity });
    if (allowed.error || !allowed.data) throw new Error('You cannot host as this identity.');
    const people = await resolvePeople(context.supabase, [data.identity]);
    const event = { ...data.event, host: people.get(data.identity)?.name || data.event.host };
    const r = await context.supabase.from('hosted_events').insert({ owner_id: context.userId, host_key: data.identity, details: event }).select('id').single();
    if (r.error) throw new Error('Your event could not be published. Please try again.');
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
