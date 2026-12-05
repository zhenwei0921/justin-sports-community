import { useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useAccount } from '@/components/account-provider';
import { managedPages } from '@/lib/managed-pages';
import { listOwnedClubs } from '@/lib/member-clubs.functions';
import { ownedPublishClubs } from '@/lib/member-clubs';
import { useLang } from '@/lib/i18n';

let chosen: { actor: string; id: string } | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const choosePublishAuthor = (id: string, actor: string) => { chosen = { actor, id }; listeners.forEach(fn => fn()); };
export function usePublishOptions() {
  const { user, actor, identity, account } = useAccount(); const load = useServerFn(listOwnedClubs);
  const owned = useQuery({ queryKey: ['owned-clubs', user?.id], queryFn: () => load(), enabled: !!user && !!account });
  return [...(identity === 'justin-sports' ? managedPages() : []), ...ownedPublishClubs(owned.data ?? [], actor).map(c => ({ id: c.id, name: c.name }))];
}
/** Every page this account owns, whichever identity is active: its own page's publish and edit controls work without switching. */
export function useOwnedPages() {
  const { user, account } = useAccount(); const load = useServerFn(listOwnedClubs);
  const owned = useQuery({ queryKey: ['owned-clubs', user?.id], queryFn: () => load(), enabled: !!user && !!account });
  return [...(account?.identities.some(i => i.id === 'justin-sports') ? managedPages() : []), ...(owned.data ?? []).map(c => ({ id: c.id, name: c.name }))];
}
export function usePublishAuthor() {
  const { actor } = useAccount(); const options = useOwnedPages(); const as = useSyncExternalStore(subscribe, () => chosen, () => null);
  return as?.actor === actor && options.some(p => p.id === as.id) ? as.id : actor;
}
export function PublishAsSelect() {
  const { actor, identity, account } = useAccount(); const listed = usePublishOptions(); const all = useOwnedPages(); const author = usePublishAuthor(); const { lang } = useLang();
  const name = account?.identities.find(i => i.id === identity)?.name ?? account?.profile.name ?? 'Personal account';
  const options = [...listed, ...all.filter(p => p.id === author && !listed.some(o => o.id === p.id))];
  if (!options.length) return null;
  return <label className="grid gap-1 text-sm font-semibold">{lang === 'zh' ? '发布身份' : 'Publish as'}<select aria-label="Publish as" className="h-11 rounded-md border border-input bg-background px-3 text-sm font-normal" value={author} onChange={e => choosePublishAuthor(e.target.value, actor)}><option value={actor}>{name}</option>{options.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>;
}
