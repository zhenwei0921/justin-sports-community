import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Send, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { loadClubChat, sendClubMessage, setClubMembership } from '@/lib/club-chat.functions';
import { usePhaseTwoText } from '@/lib/phase-two';

export function ClubChat({ clubId }: { clubId: string }) {
  const t = usePhaseTwoText();
  const qc = useQueryClient();
  const load = useServerFn(loadClubChat), send = useServerFn(sendClubMessage), member = useServerFn(setClubMembership);
  const key = ['club-chat', clubId];
  const chat = useQuery({ queryKey: key, queryFn: () => load({ data: { clubId } }), refetchInterval: 8000 });
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(fn: () => Promise<unknown>) { setBusy(true); setError(''); try { await fn(); await qc.invalidateQueries({ queryKey: key }); } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); } finally { setBusy(false); } }
  if (chat.isLoading) return <p>{t('Loading…')}</p>;
  if (chat.error) return <p role="alert">{chat.error.message}</p>;
  const d = chat.data!;
  if (!d.joined) return <div className="club-chat"><p>{t('Join this club to read and post in its group chat.')}</p><Button disabled={busy} onClick={() => run(() => member({ data: { clubId, join: true } }))}><Users />{t('Join club')}</Button>{error && <p role="alert">{error}</p>}</div>;
  return <div className="club-chat">
    <p className="club-chat-meta"><Users size={15} /> {d.members} {t('members')} · <button type="button" className="club-chat-leave" disabled={busy} onClick={() => run(() => member({ data: { clubId, join: false } }))}>{t('Leave club')}</button></p>
    <div className="club-chat-list" aria-live="polite">{d.messages.length ? d.messages.map(m => <div key={m.id} className={`inbox-message ${m.mine ? 'outgoing' : 'incoming'}`}>{!m.mine && <strong>{m.name}</strong>}<p>{m.content}</p><small>{new Date(m.createdAt).toLocaleString()}</small></div>) : <p>{t('No messages yet. Say hello!')}</p>}</div>
    <form className="club-chat-form" onSubmit={e => { e.preventDefault(); const c = text.trim(); if (!c) return; run(async () => { await send({ data: { clubId, content: c } }); setText(''); }); }}>
      <input aria-label={t('Message')} value={text} maxLength={2000} onChange={e => setText(e.target.value)} placeholder={t('Write to the club…')} />
      <Button type="submit" disabled={busy || !text.trim()} aria-label={t('Send')}><Send /></Button>
    </form>
    {error && <p role="alert">{error}</p>}
  </div>;
}
