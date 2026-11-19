import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { Heart, Megaphone, MessageCircle, MessagesSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PhotoViewer } from '@/components/photo-viewer';
import { useCommunityText } from '@/lib/community';
import { addForumReply, toggleForumLike, type ClubAnnouncement } from '@/lib/club-chat.functions';

/** Club forum topic in the Community Clubs tab: same row, likes and replies as the club forum. */
export function ClubAnnouncementCard({ item, identity }: { item: ClubAnnouncement; identity: string }) {
  const t = useCommunityText();
  const qc = useQueryClient();
  const like = useServerFn(toggleForumLike), reply = useServerFn(addForumReply);
  const [open, setOpen] = useState<number | null>(null);
  const [comments, setComments] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(task: () => Promise<unknown>) {
    setBusy(true); setError('');
    try { await task(); await qc.invalidateQueries({ queryKey: ['club-announcements', identity] }); }
    catch (e) { setError(e instanceof Error ? e.message : t('Processing…')); }
    finally { setBusy(false); }
  }
  const keys = { clubId: item.clubId, identity, postId: item.id };
  return <article className={`club-announcement${item.announcement ? '' : ' is-forum'}`}>
    <header>
      <span className="club-announcement-tag">{item.announcement ? <Megaphone size={14} /> : <MessagesSquare size={14} />}{t(item.announcement ? 'Announcement' : 'Forum')}</span>
      <Link to="/communities/$id" params={{ id: item.clubId }} className="club-announcement-club">{item.club}</Link>
      <small>{new Date(item.createdAt).toLocaleDateString()}</small>
    </header>
    {item.photos.length > 0 && <div className="club-announcement-photos">{item.photos.map((src, i) => <Button key={i} variant="ghost" onClick={() => setOpen(i)} aria-label={`${t('Open photo')} ${i + 1}`}><img src={src} alt="" loading="lazy" /></Button>)}</div>}
    {item.title && <h3>{item.title}</h3>}
    {item.body && <p>{item.body}</p>}
    <footer>
      <span>{t('Posted by')} {item.author}</span>
      <div className="club-announcement-actions">
        <Button size="sm" variant="ghost" disabled={busy} aria-pressed={item.liked} aria-label={t('Like')} onClick={() => run(() => like({ data: keys }))}><Heart className={item.liked ? 'fill-primary text-primary' : ''} />{item.likeCount}</Button>
        <Button size="sm" variant="ghost" aria-expanded={comments} aria-label={t('Comments')} onClick={() => setComments(v => !v)}><MessageCircle />{item.replies.length}</Button>
      </div>
    </footer>
    {comments && <div className="club-announcement-comments">
      {item.replies.map(r => <p key={r.id}><strong>{r.name}</strong> {r.body}</p>)}
      <form onSubmit={e => { e.preventDefault(); const body = text.trim(); if (body) run(async () => { await reply({ data: { ...keys, body } }); setText(''); }); }}>
        <Input value={text} maxLength={1000} onChange={e => setText(e.target.value)} placeholder={t('Write a comment…')} aria-label={t('Write a comment…')} />
        <Button size="sm" type="submit" disabled={busy || !text.trim()}>{t('Add comment')}</Button>
      </form>
    </div>}
    {error && <small role="alert">{error}</small>}
    <PhotoViewer photos={item.photos.map(src => ({ src, caption: item.title || item.body }))} index={open} onChange={setOpen} />
  </article>;
}
