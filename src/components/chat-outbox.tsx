import { useRef, useState } from 'react';
import { AlertCircle, Loader2, Paperclip, Trash2 } from 'lucide-react';
import { useLang } from '@/lib/i18n';

export type OutboxItem = { id: string; scope: string; text: string; file: File | null; status: 'sending' | 'failed'; error: string };

/**
 * Optimistic sending: a message shows up in the conversation at once; if delivery fails it stays there with a red "!" that retries on tap.
 * `scope` is the conversation (thread / group / channel) so a failed message only appears where it was written.
 */
export function useOutbox(scope: string, deliver: (item: { text: string; file: File | null }) => Promise<void>) {
  const [all, setAll] = useState<OutboxItem[]>([]);
  const latest = useRef(deliver); latest.current = deliver;
  const patch = (id: string, change: Partial<OutboxItem>) => setAll(prev => prev.map(i => i.id === id ? { ...i, ...change } : i));
  async function run(item: OutboxItem) {
    patch(item.id, { status: 'sending', error: '' });
    try { await latest.current({ text: item.text, file: item.file }); setAll(prev => prev.filter(i => i.id !== item.id)); }
    catch (e) { patch(item.id, { status: 'failed', error: e instanceof Error ? e.message : '' }); }
  }
  const items = all.filter(i => i.scope === scope);
  return {
    items,
    send(text: string, file: File | null) { const item: OutboxItem = { id: crypto.randomUUID(), scope, text, file, status: 'sending', error: '' }; setAll(prev => [...prev, item]); void run(item); },
    retry(id: string) { const item = all.find(i => i.id === id); if (item && item.status === 'failed') void run(item); },
    discard(id: string) { setAll(prev => prev.filter(i => i.id !== id)); },
  };
}

/** Pending / failed messages, drawn as the sender's own bubbles at the end of the list. */
export function OutboxBubbles({ outbox }: { outbox: ReturnType<typeof useOutbox> }) {
  const zh = useLang().lang === 'zh';
  return <>{outbox.items.map(item => <div key={item.id} className="chat-row outgoing outbox-row">
    {item.status === 'failed' && <button type="button" className="outbox-fail" aria-label={zh ? '发送失败，点击重发' : 'Not sent. Tap to retry'} title={item.error || undefined} onClick={() => outbox.retry(item.id)}><AlertCircle size={22} /></button>}
    <div className={`inbox-message outgoing ${item.status === 'failed' ? 'is-failed' : 'is-sending'}`}>
      {item.file && <p className="mb-1 flex items-center gap-1 text-sm"><Paperclip size={14} /><span className="truncate">{item.file.name}</span></p>}
      {item.text && <p className="whitespace-pre-wrap break-words">{item.text}</p>}
      <small className="mt-1 flex items-center justify-end gap-2">
        {item.status === 'sending' ? <><Loader2 size={12} className="animate-spin" />{zh ? '发送中…' : 'Sending…'}</> : <>
          <span role="alert">{zh ? '未发送' : 'Not sent'}</span>
          <button type="button" className="underline" onClick={() => outbox.retry(item.id)}>{zh ? '重发' : 'Retry'}</button>
          <button type="button" aria-label={zh ? '删除这条消息' : 'Delete this message'} onClick={() => outbox.discard(item.id)}><Trash2 size={12} /></button></>}
      </small>
    </div></div>)}</>;
}
