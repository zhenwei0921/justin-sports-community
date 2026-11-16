import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';
import { catalogStateSchema, isManagedCatalogItem, type CatalogVisibility } from '@/lib/managed-pages';

export type CatalogState = { itemKey: string; state: CatalogVisibility };

/** Public visibility of catalogue clubs, academies and events; anything listed here is hidden from visitors. */
export const listCatalogStates = createServerFn({ method: 'GET' }).handler(async (): Promise<CatalogState[]> => {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) return [];
  const client = createClient<Database>(url, key, { auth: { storage: undefined, persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers); if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization'); headers.set('apikey', key); return fetch(input, { ...init, headers });
  } } });
  const r = await client.from('catalog_item_states').select('item_key,state');
  if (r.error) return [];
  return (r.data ?? []).map(s => ({ itemKey: s.item_key, state: s.state === 'removed' ? 'removed' : 'unpublished' }));
});

export const setCatalogState = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => catalogStateSchema.parse(i)).handler(async ({ data, context }) => {
  const [role, identity] = await Promise.all([
    context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' }),
    context.supabase.from('managed_identities').select('id').eq('id', 'justin-sports').eq('owner_id', context.userId).maybeSingle(),
  ]);
  if (role.error || !role.data || identity.error || !identity.data) throw new Error('Only JustIn Sports can change this.');
  if (!isManagedCatalogItem(data.kind, data.itemKey)) throw new Error('This page is not managed by JustIn Sports.');
  if (data.itemKey.startsWith('club-')) {
    const club = await context.supabase.from('member_clubs').select('owner_key').eq('id', data.itemKey).maybeSingle();
    if (club.error || club.data?.owner_key !== 'justin-sports') throw new Error('This page is not managed by JustIn Sports.');
  }
  const r = data.state === 'published'
    ? await context.supabase.from('catalog_item_states').delete().eq('item_key', data.itemKey)
    : await context.supabase.from('catalog_item_states').upsert({ item_key: data.itemKey, kind: data.kind, state: data.state, updated_by: context.userId, updated_at: new Date().toISOString() });
  if (r.error) throw new Error('Could not update. Please try again.');
  return { success: true };
});
