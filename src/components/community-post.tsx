import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Heart, Bookmark, MessageCircle, Share2, ArrowUpRight, Music2, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PhotoViewer } from '@/components/photo-viewer';
import { QuickCheckout } from '@/components/quick-checkout';
import { arenaEvents, findMerchant } from '@/lib/catalog';
import { eventOffer, merchantOffers, type Offer } from '@/lib/phase-two';
import { useCommunityText, useDeviceState, type PostInteraction } from '@/lib/community';
import { useAccount } from '@/components/account-provider';
import type { Member, Post } from '@/lib/members';

export function postPhotos(post: Post) { return post.photos?.length ? post.photos : post.image ? [post.image] : []; }
export function Avatar({ member, size = 44 }: { member: Member; size?: number }) {
  return member.avatar ? <img src={member.avatar} alt={member.name} width={size} height={size} className="feed-avatar" style={{ width: size, height: size }} /> : <span className="feed-avatar feed-avatar-initial" style={{ width: size, height: size }}>{member.name.charAt(0).toUpperCase()}</span>;
}
export function PostAuthor({ member }: { member: Member }) {
  const merchant = findMerchant(member.id);
  const content = <><Avatar member={member} size={30} /><strong>{member.name}</strong></>;
  return merchant ? <Link className="plaza-author" to="/merchants/$id" params={{ id: member.id }}>{content}</Link> : <Link className="plaza-author" to="/members/$id" params={{ id: member.id }}>{content}</Link>;
}
export function PostCard({ post, member, compact = false }: { post: Post; member: Member; compact?: boolean }) {
  const t = useCommunityText();
  const { requireAccount, account } = useAccount();
  const [interaction, setInteraction] = useDeviceState<PostInteraction>(`justin-post-actions-${post.id}`, {});
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comment, setComment] = useState('');
  const [commentName, setCommentName] = useState('');
  const [openPhoto, setOpenPhoto] = useState<number | null>(null);
  const [details, setDetails] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [offer, setOffer] = useState<Offer | null>(null);
  const [audioError, setAudioError] = useState(false);
  const [actionError, setActionError] = useState('');
  const photos = postPhotos(post);
  const update = (next: PostInteraction) => { if (!requireAccount()) return; try { setInteraction(next); setActionError(''); } catch { setActionError(t('Could not save. Your device storage may be full.')); } };
  async function share() {
    if (!requireAccount()) return;
    const url = `${location.origin}/community?post=${encodeURIComponent(post.id)}`;
    try { if (navigator.share) await navigator.share({ title: member.name, text: post.text, url }); else { await navigator.clipboard.writeText(url); setShareMessage(t('Link copied')); } }
    catch (error) { if (!(error instanceof Error && error.name === 'AbortError')) setShareMessage(`${t('Copy this link')}: ${url}`); }
  }
  const actions = <div className="plaza-actions">
    <Button variant="ghost" size="sm" aria-label={t('Like')} aria-pressed={!!interaction.liked} className={interaction.liked ? 'is-liked' : ''} onClick={() => update({ ...interaction, liked: !interaction.liked })}><Heart size={18} fill={interaction.liked ? 'currentColor' : 'none'} /><span>{post.likes + Number(!!interaction.liked)}</span></Button>
    <Button variant="ghost" size="icon" title={t('Comments')} aria-label={t('Comments')} onClick={() => { if (requireAccount()) setCommentsOpen(true); }}><MessageCircle size={18} /></Button>
    <Button variant="ghost" size="icon" title={t('Share')} aria-label={t('Share')} onClick={share}><Share2 size={18} /></Button>
    <Button variant="ghost" size="icon" title={t('Save')} aria-label={t('Save')} aria-pressed={!!interaction.saved} className={interaction.saved ? 'is-saved' : ''} onClick={() => update({ ...interaction, saved: !interaction.saved })}><Bookmark size={18} fill={interaction.saved ? 'currentColor' : 'none'} /></Button>
  </div>;
  const tags = <div className="post-tags">{post.tags?.map(tag => {
    if (tag.kind === 'merchant') { const merchant = findMerchant(tag.id); return merchant ? <Button key={tag.id} variant="link" asChild><Link to="/merchants/$id" params={{ id: tag.id }}>{merchant.name}<ArrowUpRight size={14} /></Link></Button> : null; }
    const selected = tag.kind === 'product' ? merchantOffers.find(o => o.id === tag.id) : arenaEvents.find(e => e.id === tag.id);
    if (!selected) return null;
    return <Button variant="link" key={tag.id} onClick={() => setOffer(tag.kind === 'event' ? eventOffer(selected as typeof arenaEvents[number]) : selected as Offer)}>{t(selected.title)}<ArrowUpRight size={14} /></Button>;
  })}</div>;
  const music = post.audio && <div className="post-music"><span><Music2 size={14} />{post.audioName || t('Background music')}</span><audio src={post.audio} controls preload="none" onError={() => setAudioError(true)} />{audioError && <small>{t('Music unavailable')}</small>}</div>;
  const media = post.video ? <Button asChild variant="ghost" className="plaza-media"><Link to="/community/videos" search={{ post: post.id }}>{photos[0] ? <img src={photos[0]} alt={post.text} loading="lazy" /> : <div className="plaza-video-cover"><Play size={40} /></div>}<span className="plaza-play"><Play size={22} fill="currentColor" /></span></Link></Button> : photos[0] ? <Button variant="ghost" className="plaza-media" onClick={() => compact ? setDetails(true) : setOpenPhoto(0)} aria-label={post.text || t('Open photo')}><img src={photos[0]} alt={post.text} loading="lazy" />{photos.length > 1 && <span className="plaza-photo-count">{photos.length}</span>}</Button> : <Button variant="ghost" className="plaza-text-cover" onClick={() => setDetails(true)}><span>{t(post.category ?? 'Lifestyle')}</span><strong>{t(post.text)}</strong><small>JUSTIN SPORTS</small></Button>;
  return <article className={`plaza-card ${compact ? '' : 'plaza-card-full'}`} id={post.id}>
    {media}
    <div className="plaza-card-body"><div className="plaza-card-meta"><span>{t(post.category ?? 'Training')}</span><small>{t(post.local ? 'Local preview' : 'Example post')}</small></div>
      <Button variant="ghost" className="plaza-caption" onClick={() => setDetails(true)}>{t(post.text)}</Button>
      {tags}<PostAuthor member={member} />{music}{actions}{shareMessage && <small role="status" className="post-feedback">{shareMessage}</small>}{actionError && <small role="alert">{actionError}</small>}
    </div>
    <Dialog open={details} onOpenChange={setDetails}><DialogContent className="phase-dialog post-detail"><DialogTitle>{member.name}</DialogTitle><DialogDescription>{t(post.category ?? 'Training')} · {t(post.region ?? '')}</DialogDescription><PostAuthor member={member} />{photos.length > 0 && <div className="post-detail-photos">{photos.map((src, i) => <Button key={i} variant="ghost" onClick={() => setOpenPhoto(i)} aria-label={`${t('Open photo')} ${i + 1}`}><img src={src} alt={post.text} /></Button>)}</div>}<p>{t(post.text)}</p>{tags}{music}{actions}</DialogContent></Dialog>
    <Dialog open={commentsOpen} onOpenChange={setCommentsOpen}><DialogContent className="phase-dialog"><DialogTitle>{t('Comments')}</DialogTitle><DialogDescription>{t('Saved on this device only. Shared publishing starts with member login in Phase 4.')}</DialogDescription><div className="post-comments">{interaction.comments?.length ? interaction.comments.map((c, i) => <p key={i}><strong>{c.name}</strong> {c.text}</p>) : <p>{t('No comments yet.')}</p>}</div><form className="phase-form" onSubmit={e => { e.preventDefault(); if (!requireAccount() || !comment.trim() || !account) return; update({ ...interaction, comments: [...interaction.comments ?? [], { name: account.profile.name, text: comment.trim() }] }); setComment(''); }}><label>{t('Display name')}<Input required value={commentName} maxLength={80} onChange={e => setCommentName(e.target.value)} /></label><Input aria-label={t('Write a comment…')} placeholder={t('Write a comment…')} required maxLength={500} value={comment} onChange={e => setComment(e.target.value)} /><Button type="submit">{t('Add comment')}</Button></form></DialogContent></Dialog>
    <PhotoViewer photos={photos.map(src => ({ src, caption: post.text }))} index={openPhoto} onChange={setOpenPhoto} />
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </article>;
}