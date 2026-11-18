import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { findMerchant } from '@/lib/catalog';
import { signProfileAvatars } from '@/lib/avatar-signing';

/** Public display fields for any identity key (personal user ID or managed identity). */
export type DisplayPerson = { key: string; name: string; badge: string; avatar: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isPersonalKey = (key: string) => UUID.test(key);

/** Resolves names, labels and signed displayed-avatar URLs. Only public display fields are read. */
export async function resolvePeople(client: SupabaseClient<Database>, keys: string[]): Promise<Map<string, DisplayPerson>> {
  const unique = [...new Set(keys.filter(Boolean))];
  const ids = unique.filter(isPersonalKey); const managedKeys = unique.filter(k => !isPersonalKey(k));
  const [personal, managed] = await Promise.all([
    ids.length ? client.from('profiles').select('id,name,label,avatar_path').in('id', ids) : Promise.resolve({ data: [], error: null }),
    managedKeys.length ? client.from('managed_identity_profiles').select('identity_id,name,label,avatar_path').in('identity_id', managedKeys) : Promise.resolve({ data: [], error: null }),
  ]);
  if (personal.error || managed.error) throw new Error('Member names could not be loaded.');
  const rows = new Map<string, { name: string; label: string; avatar_path: string }>();
  for (const p of personal.data ?? []) rows.set(p.id, p);
  for (const m of managed.data ?? []) rows.set(m.identity_id, m);
  const paths = (managed.data ?? []).map(r => r.avatar_path).filter(Boolean);
  const signed = paths.length ? await client.storage.from('member-media').createSignedUrls(paths, 3600) : { data: [] };
  const urlByPath = new Map((signed.data ?? []).filter(s => s.signedUrl).map(s => [s.path, s.signedUrl]));
  for (const [path, url] of await signProfileAvatars(personal.data ?? [])) urlByPath.set(path, url);
  const out = new Map<string, DisplayPerson>();
  for (const key of unique) { const r = rows.get(key); const shop = r ? undefined : findMerchant(key); out.set(key, { key, name: r?.name ?? shop?.name ?? '', badge: r?.label ?? (shop ? (shop.kind === 'club' ? 'Club' : 'Academy') : ''), avatar: r?.avatar_path ? urlByPath.get(r.avatar_path) ?? '' : shop?.image ?? '' }); }
  return out;
}
