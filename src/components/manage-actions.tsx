import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { setCatalogState } from '@/lib/catalog-states.functions';
import { manageHostedEvent } from '@/lib/hosted-events.functions';
import type { CatalogVisibility } from '@/lib/managed-pages';
import { useLang } from '@/lib/i18n';

function useRun() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); setError(''); try { await fn(); await qc.invalidateQueries(); } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); } finally { setBusy(false); } };
  return { busy, error, run };
}

function Actions({ published, busy, error, onToggle, onRemove, canToggle = true }: { published: boolean; busy: boolean; error: string; onToggle: () => void; onRemove: () => void; canToggle?: boolean }) {
  const { lang } = useLang(); const txt = (en: string, zh: string) => lang === 'zh' ? zh : en;
  return <div className="flex flex-wrap items-center gap-2 mt-3">
    {!published && <span className="section-label text-destructive">{txt('Unpublished', '未发布')}</span>}
    {canToggle && <Button variant="outline" size="sm" disabled={busy} onClick={onToggle}>{published ? <EyeOff size={16} /> : <Eye size={16} />}{published ? txt('Unpublish', '下架') : txt('Publish', '发布')}</Button>}
    <AlertDialog>
      <AlertDialogTrigger asChild><Button variant="destructive" size="sm" disabled={busy}><Trash2 size={16} />{txt('Remove', '移除')}</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>{txt('Remove permanently?', '确定永久移除？')}</AlertDialogTitle><AlertDialogDescription>{txt('It will disappear from the whole site. This cannot be undone.', '将从全站消失，且无法恢复。')}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>{txt('Cancel', '取消')}</AlertDialogCancel><AlertDialogAction onClick={onRemove}>{txt('Remove', '移除')}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    {error && <p role="alert" className="w-full text-sm text-destructive">{error}</p>}
  </div>;
}

/** Publish, unpublish or remove a catalogue club, academy or event (JustIn Sports admin only). */
export function CatalogActions({ id, kind, state }: { id: string; kind: 'club' | 'event'; state: CatalogVisibility | undefined }) {
  const set = useServerFn(setCatalogState); const { busy, error, run } = useRun();
  return <Actions published={!state} busy={busy} error={error}
    onToggle={() => void run(() => set({ data: { itemKey: id, kind, state: state ? 'published' : 'unpublished' } }))}
    onRemove={() => void run(() => set({ data: { itemKey: id, kind, state: 'removed' } }))} />;
}

/** Publish, unpublish or remove an Arena event the signed-in account hosted. */
export function HostedEventActions({ id, published }: { id: string; published: boolean }) {
  const act = useServerFn(manageHostedEvent); const { busy, error, run } = useRun();
  return <Actions published={published} busy={busy} error={error}
    onToggle={() => void run(() => act({ data: { id, action: published ? 'unpublish' : 'publish' } }))}
    onRemove={() => void run(() => act({ data: { id, action: 'remove' } }))} />;
}
