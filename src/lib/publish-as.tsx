import { useSyncExternalStore } from 'react';
import { useAccount } from '@/components/account-provider';
import { isManagedPage, managedPages } from '@/lib/managed-pages';
import { useLang } from '@/lib/i18n';

let chosen: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const setChosen = (v: string | null) => { chosen = v; listeners.forEach(fn => fn()); };

/** Identity new posts, events and products are published as. JustIn Sports may pick one of its managed pages. */
export function usePublishAuthor() {
  const { identity, actor } = useAccount();
  const as = useSyncExternalStore(subscribe, () => chosen, () => null);
  return identity === 'justin-sports' && as && isManagedPage(as) ? as : actor;
}

export function PublishAsSelect() {
  const { identity } = useAccount();
  const { lang } = useLang();
  const as = useSyncExternalStore(subscribe, () => chosen, () => null);
  if (identity !== 'justin-sports') return null;
  return <label className="grid gap-1 text-sm font-semibold">{lang === 'zh' ? '发布身份' : 'Publish as'}
    <select className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal" value={as ?? ''} onChange={e => setChosen(e.target.value || null)}>
      <option value="">JustIn Sports</option>
      {managedPages().map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  </label>;
}
