import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { Bookmark, Heart, ImagePlus, MessageCircle, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { PhotoViewer } from '@/components/photo-viewer';
import { JoinButton } from '@/components/join-form';
import { clubs, type ClubId } from '@/lib/clubs';
import { programmePhotos } from '@/lib/programme-photos';
import { useLang } from '@/lib/i18n';
import { MAX_POST_PHOTOS, useCommunity, type Member, type Post } from '@/lib/members';

export function Avatar({ member, size = 44 }: { member: Member; size?: number }) {
  return member.avatar
    ? <img src={member.avatar} alt={member.name} width={size} height={size} className="feed-avatar" style={{ width: size, height: size }} />
    : <span className="feed-avatar feed-avatar-initial" style={{ width: size, height: size }}>{member.name.charAt(0).toUpperCase()}</span>;
}

export function postPhotos(post: Post): string[] {
  return post.photos?.length ? post.photos : post.image ? [post.image] : [];
}

export function PostCard({ post, member }: { post: Post; member: Member }) {
  const { t } = useLang();
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [idx, setIdx] = useState(0);
  const club = clubs.find(c => c.id === post.sport);
  const photos = postPhotos(post);
  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    setIdx(Math.round(el.scrollLeft / el.clientWidth));
  };
  return <article className="feed-card ig-card">
    <header className="feed-card-head">
      <Link to="/members/$id" params={{ id: member.id }} className="feed-author"><Avatar member={member} size={36} /><span><strong>{member.name}</strong><small>{club ? t(club.name) : t(member.badge)}</small></span></Link>
      {photos.length > 1 && <span className="ig-count">{idx + 1}/{photos.length}</span>}
    </header>
    {photos.length > 0 && <div className="ig-media">
      <div className="ig-track" onScroll={onScroll}>
        {photos.map((src, i) => (
          <button key={`${src.slice(0, 32)}-${i}`} type="button" onClick={() => setOpen(i)} onDoubleClick={() => setLiked(true)} aria-label={`${t('Open photo')} ${i + 1}`}>
            <img src={src} alt={post.text} loading="lazy" />
          </button>
        ))}
      </div>
    </div>}
    <div className="ig-actions">
      <button type="button" className={liked ? 'is-liked' : ''} onClick={() => setLiked(v => !v)} aria-pressed={liked} aria-label="Like"><Heart size={24} fill={liked ? 'currentColor' : 'none'} /></button>
      <button type="button" aria-label="Comment"><MessageCircle size={24} /></button>
      <button type="button" aria-label="Share" onClick={() => navigator.share?.({ title: member.name, text: post.text, url: location.href }).catch(() => {})}><Send size={22} /></button>
      {photos.length > 1 && <span className="ig-dots">{photos.map((_, i) => <i key={i} className={i === idx ? 'on' : ''} />)}</span>}
      <button type="button" className="ig-save" onClick={() => setSaved(v => !v)} aria-pressed={saved} aria-label="Save"><Bookmark size={22} fill={saved ? 'currentColor' : 'none'} /></button>
    </div>
    <p className="ig-likes">{post.likes + (liked ? 1 : 0)} {t('likes')}</p>
    <p className="ig-caption"><Link to="/members/$id" params={{ id: member.id }}><strong>{member.handle.replace('@', '')}</strong></Link> {t(post.text)}</p>
    <p className="ig-time">{post.time}</p>
    <PhotoViewer photos={photos.map((src) => ({ src, caption: post.text }))} index={open} onChange={setOpen} />
  </article>;
}

// Downscale to max 1280px JPEG so 20 photos still fit comfortably.
async function compressImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const max = 1280;
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.75);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function CommunityFeed() {
  const { t } = useLang();
  const { me, meMember, posts, findMember, addPost } = useCommunity();
  const [filter, setFilter] = useState<ClubId | 'all'>('all');
  const [text, setText] = useState('');
  const [pending, setPending] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const shown = posts.filter(p => filter === 'all' || p.sport === filter);
  async function onFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const room = MAX_POST_PHOTOS - pending.length;
    if (!files.length || room <= 0) return;
    setBusy(true);
    try {
      const added = await Promise.all(files.slice(0, room).map(compressImage));
      setPending(prev => [...prev, ...added]);
    } catch { /* ignore unreadable files */ } finally {
      setBusy(false);
    }
  }
  async function onPost(e: FormEvent) {
    e.preventDefault();
    if (!me || !text.trim()) return;
    const photos = pending;
    const post: Omit<Post, 'id' | 'memberId' | 'time' | 'likes'> = { sport: me.sport, text: text.trim().slice(0, 500), photos };
    if (photos[0] !== undefined) post.image = photos[0];
    await addPost(post);
    setText('');
    setPending([]);
  }
  return <section id="feed" className="section site-container">
    <div className="section-head">
      <div><p className="section-label mb-4">{t('Member feed')}</p><h2 className="section-heading">{t('WHAT THE CREW')} <em>{t('IS UP TO.')}</em></h2></div>
      <p className="section-intro">{t('Check-ins, wins and training moments from members. Tap a name to see their profile.')}</p>
    </div>
    <div className="feed-layout">
      <div className="feed-main">
        {meMember ? <form className="feed-composer" onSubmit={onPost}>
          <Avatar member={meMember} />
          <div className="composer-body">
            <Textarea value={text} onChange={e => setText(e.target.value)} maxLength={500} rows={2} placeholder={t('Share today’s training…')} aria-label={t('Share today’s training…')} />
            {pending.length > 0 && <div className="composer-photos">
              {pending.map((src, i) => <figure key={i}>
                <img src={src} alt="" />
                <button type="button" aria-label={`${t('Remove photo')} ${i + 1}`} onClick={() => setPending(prev => prev.filter((_, j) => j !== i))}><X size={14} /></button>
              </figure>)}
            </div>}
            <div className="composer-actions">
              <label className="composer-add">
                <input type="file" accept="image/*" multiple hidden onChange={onFiles} disabled={busy || pending.length >= MAX_POST_PHOTOS} aria-label={t('Add photos')} />
                <ImagePlus size={18} />{t('Add photos')}<span className="composer-count">{pending.length} / {MAX_POST_PHOTOS}</span>
              </label>
              <Button variant="sport" type="submit" disabled={!text.trim() || busy}>{t('Post')}<Send /></Button>
            </div>
          </div>
        </form> : <div className="feed-composer feed-guest"><p>{t('Join the community to post your own check-ins.')}</p><JoinButton /></div>}
        <div className="feed-filters">{(['all', ...clubs.map(c => c.id)] as const).map(id => <button key={id} type="button" className={filter === id ? 'is-active' : ''} onClick={() => setFilter(id)}>{id === 'all' ? t('All') : t(clubs.find(c => c.id === id)!.name)}</button>)}</div>
        {shown.map(p => { const m = findMember(p.memberId); return m ? <PostCard key={p.id} post={p} member={m} /> : null; })}
      </div>
    </div>
  </section>;
}
