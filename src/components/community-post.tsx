import { PostVideoCover, PostVideoPlayer } from '@/components/post-video';
import { isReel } from '@/lib/reels';
import { autoTone } from '@/lib/post-backgrounds';
import { useSocial } from '@/lib/social';
import { useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Heart, Bookmark, MessageCircle, Share2, ArrowUpRight, Music2, ChevronLeft, ChevronRight, Film } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PhotoViewer } from '@/components/photo-viewer';
import { QuickCheckout } from '@/components/quick-checkout';
import { arenaEvents, findMerchant, sportName, sports } from '@/lib/catalog';
import { eventOffer, merchantOffers, type Offer } from '@/lib/phase-two';
import { useCommunityText } from '@/lib/community';
import { useAccount } from '@/components/account-provider';
import type { Member, Post } from '@/lib/members';
import { PostSettings } from './post-settings';
import { PersonLink } from './person-link';
import { isMemberClubId } from '@/lib/member-clubs';
import { PostComments } from './post-comments';
import { SharePostSheet } from '@/components/post-share';

export function postPhotos(post: Post) { return post.photos?.length ? post.photos : post.image ? [post.image] : []; }
/** The picture that stands for a post in grids: first photo, else the video's cover, so video posts never fall back to a text tile. */
export function postCover(post: Post) { return postPhotos(post)[0] || post.videoPoster || post.image || ''; }

/** Grid feed shared by member profiles and merchant pages: one cover tile per post, each opening the same post page. */
export function PostGrid({ posts }: { posts: Post[] }) {
  const navigate = useNavigate();
  return <div className="profile-grid">{posts.map(p => { const photos = postPhotos(p); const cover = postCover(p); const count = photos.length + (p.video ? 1 : 0); return <Button key={p.id} variant="ghost" className="profile-grid-item" onClick={() => void navigate({ to: '/posts/$id', params: { id: p.id } })} aria-label={p.text}>{cover ? <img src={cover} alt={p.text} loading="lazy" /> : <span className="profile-text-tile">{p.text}</span>}{count > 1 && <span className="profile-grid-count">{count}</span>}{p.video && <Film className="profile-grid-count" size={22} />}</Button>; })}</div>;
}
export function Avatar({ member, size = 44 }: { member: Member; size?: number }) {
  return member.avatar ? <img src={member.avatar} alt={member.name} width={size} height={size} className="feed-avatar" style={{ width: size, height: size }} /> : <span className="feed-avatar feed-avatar-initial" style={{ width: size, height: size }}>{member.name.charAt(0).toUpperCase()}</span>;
}
export function PostAuthor({ member }: { member: Member }) {
  const merchant = findMerchant(member.id) || isMemberClubId(member.id);
  const content = <><Avatar member={member} size={30} /><strong>{member.name}</strong></>;
  return merchant ? <Link className="plaza-author" to="/merchants/$id" params={{ id: member.id }}>{content}</Link> : <Link className="plaza-author" to="/members/$id" params={{ id: member.id }}>{content}</Link>;
}
/** Every selected photo gets its own slide. A separate poster covers the video without consuming a photo. */
function PostCarousel({ post, photos, onPhoto, videoLink }: { post: Post; photos: string[]; onPhoto: (index: number) => void; videoLink?: ReactNode }) {
  const [at, setAt] = useState(0); const track = useRef<HTMLDivElement>(null);
  const shown = photos; const total = shown.length + (post.video ? 1 : 0);
  const go = (to: number) => track.current?.scrollTo({ left: to * track.current.clientWidth, behavior: 'smooth' });
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  return <div className="post-carousel">
    <div className="post-carousel-track" ref={track} onTouchStart={stop} onTouchEnd={stop} onScroll={e => setAt(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
      {post.video && <div className="post-carousel-slide">{videoLink ?? <PostVideoPlayer src={post.video} poster={post.videoPoster || photos[0]} alt={post.text} />}</div>}
      {shown.map((src, i) => <button type="button" key={i} className="post-carousel-slide" aria-label={`Open photo ${i + 1}`} onClick={() => onPhoto(i)}><img src={src} alt={post.text} loading="lazy" /></button>)}
    </div>
    <span className="plaza-photo-count">{at + 1}/{total}</span>
    {at > 0 && <button type="button" className="post-carousel-nav prev" aria-label="Previous" onClick={() => go(at - 1)}><ChevronLeft size={18} /></button>}
    {at < total - 1 && <button type="button" className="post-carousel-nav next" aria-label="Next" onClick={() => go(at + 1)}><ChevronRight size={18} /></button>}
    <div className="post-carousel-dots" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i === at ? 'is-active' : ''} />)}</div>
  </div>;
}
/** `manage` offers post settings; PostSettings itself shows them only to the identity that owns the post or its page. */
/** Posts without a picture get a generated cover: the sport's photo (or a colour wash) behind the text, always the same shape as a photo. */
const coverTone = autoTone;
const coverImage = (sport: string): React.CSSProperties | undefined => { const image = sports.find(s => s.id === sport)?.image; return image ? { backgroundImage: `linear-gradient(160deg, oklch(0.12 0.02 140 / 62%), oklch(0.12 0.02 140 / 88%)), url(${image})` } : undefined; };

export function PostCard({ post, member, compact = false, onChanged, manage = false, detail = false, reelScope = false }: { post: Post; member: Member; compact?: boolean; onChanged?: () => void; manage?: boolean; detail?: boolean; reelScope?: boolean }) {
  const t = useCommunityText();
  const { requireAccount } = useAccount();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const social = useSocial();
  const [actionBusy, setActionBusy] = useState(false);
  const liked = social.liked.includes(post.id);
  const saved = social.saved.includes(post.id);
  const [openPhoto, setOpenPhoto] = useState<number | null>(null);
  const [details, setDetails] = useState(false);
  const navigate = useNavigate();
  // Every live post opens the same post page; archived posts have no page, so they keep the small viewer.
  const openDetails = () => { if (post.archived) setDetails(true); else void navigate({ to: '/posts/$id', params: { id: post.id } }); };
  const [shareOpen, setShareOpen] = useState(false);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [audioError, setAudioError] = useState(false);
  const [actionError, setActionError] = useState('');
  const photos = postPhotos(post);
  async function react(kind: 'like' | 'save') {
    if (!requireAccount() || actionBusy) return;
    const active = !(kind === 'like' ? liked : saved);
    setActionBusy(true); setActionError('');
    try { await social.change(kind, post.id, active); }
    catch (e) { setActionError(e instanceof Error ? e.message : 'Please try again.'); }
    finally { setActionBusy(false); }
  }
  function share() { if (requireAccount()) setShareOpen(true); }
  const settings = manage && <PostSettings post={post} saved={saved} onSave={() => void react('save')} onChanged={onChanged} />;
  const actions = <div className="plaza-actions">
    <Button variant="ghost" size="sm" aria-label={t('Like')} aria-pressed={liked} className={liked ? 'is-liked' : ''} disabled={actionBusy} onClick={() => void react('like')}><Heart size={18} fill={liked ? 'currentColor' : 'none'} /><span>{post.likes}</span></Button>
    <Button variant="ghost" size="icon" title={t('Comments')} aria-label={t('Comments')} onClick={() => { if (!requireAccount()) return; if (detail) document.querySelector('.post-comments-inline')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); else setCommentsOpen(true); }}><MessageCircle size={18} /></Button>
    <Button variant="ghost" size="icon" title={t('Share')} aria-label={t('Share')} onClick={share}><Share2 size={18} /></Button>
    <Button variant="ghost" size="icon" title={t('Save')} aria-label={t('Save')} aria-pressed={saved} className={saved ? 'is-saved' : ''} disabled={actionBusy} onClick={() => void react('save')}><Bookmark size={18} fill={saved ? 'currentColor' : 'none'} /></Button>
    {!compact && settings}
  </div>;
  const tags = <div className="post-tags">{post.tags?.map(tag => {
    if (tag.kind === 'reel') return null;
    if (tag.kind === 'recap') return <Button key={`recap-${tag.id}`} variant="link" asChild><Link to="/events/$id" params={{ id: tag.id }}>{t('Event recap')}<ArrowUpRight size={14} /></Link></Button>;
    if (tag.kind === 'merchant') { const merchant = findMerchant(tag.id); return merchant ? <Button key={tag.id} variant="link" asChild><Link to="/merchants/$id" params={{ id: tag.id }}>{merchant.name}<ArrowUpRight size={14} /></Link></Button> : null; }
    const selected = tag.kind === 'product' ? merchantOffers.find(o => o.id === tag.id) : arenaEvents.find(e => e.id === tag.id);
    if (!selected) return null;
    return <Button variant="link" key={tag.id} onClick={() => setOffer(tag.kind === 'event' ? eventOffer(selected as typeof arenaEvents[number]) : selected as Offer)}>{t(selected.title)}<ArrowUpRight size={14} /></Button>;
  })}</div>;
  const music = post.audio && <div className="post-music"><span><Music2 size={14} />{post.audioName || t('Background music')}</span><audio src={post.audio} controls preload="none" onError={() => setAudioError(true)} />{audioError && <small>{t('Music unavailable')}</small>}</div>;
  const mixed = !!post.video && photos.length > 0;
  // Plaza and profile cards show a still cover with a small video badge that opens the post page.
  // Only the post page (detail) plays the video, in place; a photo + video post gives the video and each photo its own page.
  const videoPoster = post.videoPoster || photos[0] || post.image;
  const videoCover = post.video ? <PostVideoCover id={post.id} src={post.video} poster={videoPoster} alt={post.text} reel={isReel(post)} author={reelScope ? post.memberId : undefined} /> : null;
  const media = post.video && !detail && mixed ? <PostCarousel post={post} photos={photos} onPhoto={() => openDetails()} videoLink={videoCover} />
    : post.video && !detail ? <PostVideoCover id={post.id} src={post.video} poster={videoPoster} alt={post.text} count={mixed ? photos.length + 1 : undefined} reel={isReel(post)} author={reelScope ? post.memberId : undefined} />
    : post.video && !mixed ? <PostVideoPlayer src={post.video} poster={videoPoster} alt={post.text} />
    : mixed || (!compact && photos.length > 1) ? <PostCarousel post={post} photos={photos} onPhoto={setOpenPhoto} />
    : photos[0] ? <Button variant="ghost" className="plaza-media" onClick={() => compact ? openDetails() : setOpenPhoto(0)} aria-label={post.text || t('Open photo')}><img src={photos[0]} alt={post.text} loading="lazy" />{photos.length > 1 && <span className="plaza-photo-count">{photos.length}</span>}</Button> : <Button variant="ghost" className="plaza-text-cover" data-tone={coverTone(post.sport)} style={coverImage(post.sport)} onClick={() => openDetails()}><span>{t(post.category ?? 'Lifestyle')}</span><strong>{t(post.text)}</strong><small>{sportName(post.sport).toUpperCase()} · JUSTIN SPORTS</small></Button>;
  // One post page everywhere (Community, profiles and /posts/$id): author, media, text, actions, then the comments below.
  if (detail) return <div className="post-detail-view" id={post.id}>
    <PostAuthor member={member} />
    {mixed || photos.length > 1 ? <PostCarousel post={post} photos={photos} onPhoto={setOpenPhoto} />
      : post.video ? <PostVideoPlayer src={post.video} poster={videoPoster} alt={post.text} />
      : photos[0] ? <Button variant="ghost" className="post-detail-single" onClick={() => setOpenPhoto(0)} aria-label={`${t('Open photo')} 1`}><img src={photos[0]} alt={post.text} /></Button> : null}
    <p className="post-detail-text">{t(post.text)}</p>{tags}{music}{actions}{actionError && <small role="alert">{actionError}</small>}
    <PostComments post={post} member={member} open inline onOpenChange={() => {}} />
    <SharePostSheet post={post} open={shareOpen} onOpenChange={setShareOpen} />
    <PhotoViewer photos={photos.map(src => ({ src, caption: post.text }))} index={openPhoto} onChange={setOpenPhoto} />
  </div>;
  return <article className={`plaza-card ${compact ? '' : 'plaza-card-full'}`} id={post.id}>
    {media}
    <div className="plaza-card-body"><div className="plaza-card-meta"><span>{t(post.category ?? 'Training')}</span>{post.club && <Link to="/communities/$id" params={{ id: post.memberId }} className="plaza-club-tag">{post.club}</Link>}<small>{post.cloud ? new Date(post.createdAt ?? 0).toLocaleDateString() : t(post.local ? 'Local preview' : 'Example post')}</small></div>
      <Button variant="ghost" className="plaza-caption" onClick={() => openDetails()}>{t(post.text)}</Button>
      {tags}<div className="plaza-author-row"><PostAuthor member={member} />{compact && settings}</div>{music}{actions}{actionError && <small role="alert">{actionError}</small>}
    </div>
    <Dialog open={details} onOpenChange={setDetails}><DialogContent className="phase-dialog post-detail"><DialogTitle>{member.name}</DialogTitle><DialogDescription>{t(post.category ?? 'Training')} · {t(post.region ?? '')}</DialogDescription><PostCard post={post} member={member} detail manage={manage} onChanged={() => { setDetails(false); onChanged?.(); }} /></DialogContent></Dialog>
    <PostComments post={post} member={member} open={commentsOpen} onOpenChange={setCommentsOpen} />
    <SharePostSheet post={post} open={shareOpen} onOpenChange={setShareOpen} />
    <PhotoViewer photos={photos.map(src => ({ src, caption: post.text }))} index={openPhoto} onChange={setOpenPhoto} />
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </article>;
}