import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { editableIdentityIds } from '@/lib/account';
import { cleanDetails, detailKinds, normalizeDetails, profileDetailsSchema, type DetailKind } from '@/lib/profile-details';

const keySchema = z.string().trim().min(1).max(100);

export const getProfileDetails = createServerFn({ method: 'GET' })
  .inputValidator((input: { id: string; kind: DetailKind }) => z.object({ id: keySchema, kind: z.enum(detailKinds) }).parse(input))
  .handler(async ({ data }) => {
    const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    if (!url || !key) throw new Error('Profile details are temporarily unavailable.');
    const client = createClient(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
        headers.set('apikey', key);
        return fetch(input, { ...init, headers });
      } },
    });
    const result = await client.from('profile_details').select('details,updated_at').eq('profile_key', data.id).maybeSingle();
    if (result.error) throw new Error('Profile details could not be loaded.');
    return { saved: !!result.data, details: result.data ? normalizeDetails(result.data.details, data.kind) : null };
  });

export const saveProfileDetails = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ id: keySchema, kind: z.enum(detailKinds), details: profileDetailsSchema }).strict().parse(input))
  .handler(async ({ data, context }) => {
    if (data.id !== context.userId) {
      if (!editableIdentityIds.some(i => i === data.id)) throw new Error('You cannot edit this profile.');
      const admin = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
      if (admin.error || !admin.data) throw new Error('You cannot edit this profile.');
      const identity = await context.supabase.from('managed_identities').select('id').eq('owner_id', context.userId).eq('id', data.id).maybeSingle();
      if (identity.error || !identity.data) throw new Error('You cannot edit this profile.');
    }
    const details = cleanDetails(data.details, data.kind);
    const r = await context.supabase.from('profile_details').upsert({ profile_key: data.id, owner_id: context.userId, kind: data.kind, details, updated_at: new Date().toISOString() }).select('profile_key').single();
    if (r.error) throw new Error('Your details could not be saved. Please try again.');
    return { success: true, details };
  });
