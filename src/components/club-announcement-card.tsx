import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { Heart, Megaphone, MessageCircle, MessagesSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PhotoViewer } from '@/components/photo-viewer';
import { useCommunityText } from '@/lib/community';
import { addForumReply, toggleForumLike, type ClubAnnouncement } from '@/lib/club-chat.functions';

/** Club forum topic in the Community Clubs tab, rendered with the same plaza-card layout as Explore/Following. */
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
  const kind = item.announcement ? 'Announcement' : 'Forum';
  const caption = [item.title, item.body].filter(Boolean).join(' — ');
  const media = item.photos[0]
    ? <Button variant="ghost" className="plaza-media" onClick={() => setOpen(0)} aria-label={caption || t('Open photo')}><img src={item.photos[0]} alt={caption} loading="lazy" />{item.photos.length > 1 && <span className="plaza-photo-count">{item.photos.length}</span>}</Button>
    : <Button variant="ghost" className="plaza-text-cover" onClick={() => setComments(true)}><span>{t(kind)}</span>{item.title && <strong>{item.title}</strong>}{item.body && <p className="club-cover-body">{item.body}</p>}<small>{item.club}</small></Button>;
  return <article className={`plaza-card club-forum-card${item.announcement ? ' is-announcement' : ''}`} id={item.id}>
    {media}
    <div className="plaza-card-body">
      <div className="plaza-card-meta">
        <span className="club-forum-kind">{item.announcement ? <Megaphone size={12} /> : <MessagesSquare size={12} />}{t(kind)}</span>
        <Link to="/communities/$id" params={{ id: item.clubId }} className="plaza-club-tag">{item.club}</Link>
        <small>{new Date(item.createdAt).toLocaleDateString()}</small>
      </div>
      {item.photos.length > 0 && <Button variant="ghost" className="plaza-caption" onClick={() => setComments(true)}>{caption}</Button>}
      <span className="plaza-author"><span className="feed-avatar feed-avatar-initial" style={{ width: 30, height: 30 }}>{item.author.charAt(0).toUpperCase()}</span><strong>{item.author}</strong></span>
      <div className="plaza-actions">
        <Button variant="ghost" size="sm" disabled={busy} aria-pressed={item.liked} aria-label={t('Like')} className={item.liked ? 'is-liked' : ''} onClick={() => run(() => like({ data: keys }))}><Heart size={18} fill={item.liked ? 'currentColor' : 'none'} /><span>{item.likeCount}</span></Button>
        <Button variant="ghost" size="sm" aria-label={t('Comments')} onClick={() => setComments(true)}><MessageCircle size={18} /><span>{item.replies.length}</span></Button>
      </div>
      {error && <small role="alert">{error}</small>}
    </div>
    <Dialog open={comments} onOpenChange={setComments}><DialogContent className="phase-dialog post-detail">
      <DialogTitle>{item.title || item.club}</DialogTitle><DialogDescription>{t(kind)} · {item.club} · {t('Posted by')} {item.author}</DialogDescription>
      {item.photos.length > 0 && <div className="post-detail-photos">{item.photos.map((src, i) => <Button key={i} variant="ghost" onClick={() => setOpen(i)} aria-label={`${t('Open photo')} ${i + 1}`}><img src={src} alt="" /></Button>)}</div>}
      {item.body && <p>{item.body}</p>}
      <div className="post-comments">{item.replies.length ? item.replies.map(r => <p key={r.id}><strong>{r.name}</strong> {r.body}</p>) : <p>{t('No comments yet.')}</p>}</div>
      {error && <p role="alert">{error}</p>}
      <form className="phase-form" onSubmit={e => { e.preventDefault(); const body = text.trim(); if (body) run(async () => { await reply({ data: { ...keys, body } }); setText(''); }); }}>
        <Input value={text} maxLength={1000} onChange={e => setText(e.target.value)} placeholder={t('Write a comment…')} aria-label={t('Write a comment…')} />
        <Button type="submit" disabled={busy || !text.trim()}>{t('Add comment')}</Button>
      </form>
    </DialogContent></Dialog>
    <PhotoViewer photos={item.photos.map(src => ({ src, caption }))} index={open} onChange={setOpen} />
  </article>;
}
