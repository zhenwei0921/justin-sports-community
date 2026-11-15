import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { hostedEventSchema } from '@/lib/phase-two';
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
  const r = await publicClient().from('hosted_events').select('id,host_key,details').order('created_at', { ascending: false }).limit(200);
  if (r.error) throw new Error('Events could not be loaded.');
  return (r.data ?? []).flatMap(row => {
    const v = hostedEventSchema.safeParse(row.details);
    return v.success ? [{ ...v.data, id: `hosted-${row.id}`, hostKey: row.host_key }] : [];
  });
});

export const publishHostedEvent = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ identity: z.string().trim().min(1).max(100), event: z.unknown() }).transform(v => ({ identity: v.identity, event: hostedEventSchema.parse(v.event) })).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.from('hosted_events').insert({ owner_id: context.userId, host_key: data.identity, details: data.event }).select('id').single();
    if (r.error) throw new Error('Your event could not be published. Please try again.');
    return { id: `hosted-${r.data.id}` };
  });
