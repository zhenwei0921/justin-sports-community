import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { addComment, listComments } from '@/lib/posts.functions';
import { useSocial } from '@/lib/social';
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
import { PostSettings } from './post-settings';
import { PersonLink } from './person-link';

export function postPhotos(post: Post) { return post.photos?.length ? post.photos : post.image ? [post.image] : []; }
export function Avatar({ member, size = 44 }: { member: Member; size?: number }) {
  return member.avatar ? <img src={member.avatar} alt={member.name} width={size} height={size} className="feed-avatar" style={{ width: size, height: size }} /> : <span className="feed-avatar feed-avatar-initial" style={{ width: size, height: size }}>{member.name.charAt(0).toUpperCase()}</span>;
}
export function PostAuthor({ member }: { member: Member }) {
  const merchant = findMerchant(member.id);
  const content = <><Avatar member={member} size={30} /><strong>{member.name}</strong></>;
  return merchant ? <Link className="plaza-author" to="/merchants/$id" params={{ id: member.id }}>{content}</Link> : <Link className="plaza-author" to="/members/$id" params={{ id: member.id }}>{content}</Link>;
}
/** `manage` shows the owner's post settings; only profile pages and the Manage console pass it, never Community. */
export function PostCard({ post, member, compact = false, onChanged, manage = false }: { post: Post; member: Member; compact?: boolean; onChanged?: () => void; manage?: boolean }) {
  const t = useCommunityText();
  const { requireAccount, account, actor } = useAccount();
  const [interaction, setInteraction] = useDeviceState<PostInteraction>(`justin-post-actions-${post.id}`, {});
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comment, setComment] = useState('');
  const social = useSocial();
  const client = useQueryClient();
  const submitComment = useServerFn(addComment);
  const loadComments = useServerFn(listComments);
  const comments = useQuery({ queryKey: ['post-comments', post.id], queryFn: () => loadComments({ data: { postId: post.id } }), enabled: !!post.cloud && commentsOpen });
  const [actionBusy, setActionBusy] = useState(false);
  const liked = social.liked.includes(post.id);
  const saved = social.saved.includes(post.id);
  const [openPhoto, setOpenPhoto] = useState<number | null>(null);
  const [details, setDetails] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [offer, setOffer] = useState<Offer | null>(null);
  const [audioError, setAudioError] = useState(false);
  const [actionError, setActionError] = useState('');
  const photos = postPhotos(post);
  const update = (next: PostInteraction) => { if (!requireAccount()) return; try { setInteraction(next); setActionError(''); } catch { setActionError(t('Could not save. Your device storage may be full.')); } };
  async function react(kind: 'like' | 'save') {
    if (!requireAccount() || actionBusy) return;
    const active = !(kind === 'like' ? liked : saved);
    setActionBusy(true); setActionError('');
    try { await social.change(kind, post.id, active); }
    catch (e) { setActionError(e instanceof Error ? e.message : 'Please try again.'); }
    finally { setActionBusy(false); }
  }
  async function commentSubmit() {
    if (!requireAccount() || !account || !comment.trim() || actionBusy) return;
    setActionBusy(true); setActionError('');
    try {
      if (post.cloud) {
        await submitComment({ data: { postId: post.id, text: comment.trim(), identity: actor } });
        await client.invalidateQueries({ queryKey: ['post-comments', post.id] });
        await client.invalidateQueries({ queryKey: ['cloud-posts'] });
      } else update({ ...interaction, comments: [...interaction.comments ?? [], { name: account.profile.name, text: comment.trim() }] });
      setComment('');
    } catch (e) { setActionError(e instanceof Error ? e.message : 'Please try again.'); }
    finally { setActionBusy(false); }
  }
  async function share() {
    if (!requireAccount()) return;
    const url = `${location.origin}/community?post=${encodeURIComponent(post.id)}`;
    try { if (navigator.share) await navigator.share({ title: member.name, text: post.text, url }); else { await navigator.clipboard.writeText(url); setShareMessage(t('Link copied')); } }
    catch (error) { if (!(error instanceof Error && error.name === 'AbortError')) setShareMessage(`${t('Copy this link')}: ${url}`); }
  }
  const actions = <div className="plaza-actions">
    <Button variant="ghost" size="sm" aria-label={t('Like')} aria-pressed={liked} className={liked ? 'is-liked' : ''} disabled={actionBusy} onClick={() => void react('like')}><Heart size={18} fill={liked ? 'currentColor' : 'none'} /><span>{post.likes}</span></Button>
    <Button variant="ghost" size="icon" title={t('Comments')} aria-label={t('Comments')} onClick={() => { if (requireAccount()) setCommentsOpen(true); }}><MessageCircle size={18} /></Button>
    <Button variant="ghost" size="icon" title={t('Share')} aria-label={t('Share')} onClick={share}><Share2 size={18} /></Button>
    <Button variant="ghost" size="icon" title={t('Save')} aria-label={t('Save')} aria-pressed={saved} className={saved ? 'is-saved' : ''} disabled={actionBusy} onClick={() => void react('save')}><Bookmark size={18} fill={saved ? 'currentColor' : 'none'} /></Button>
    {manage && <PostSettings post={post} saved={saved} onSave={() => void react('save')} onChanged={onChanged} />}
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
    <div className="plaza-card-body"><div className="plaza-card-meta"><span>{t(post.category ?? 'Training')}</span><small>{post.cloud ? new Date(post.createdAt ?? 0).toLocaleDateString() : t(post.local ? 'Local preview' : 'Example post')}</small></div>
      <Button variant="ghost" className="plaza-caption" onClick={() => setDetails(true)}>{t(post.text)}</Button>
      {tags}<PostAuthor member={member} />{music}{actions}{shareMessage && <small role="status" className="post-feedback">{shareMessage}</small>}{actionError && <small role="alert">{actionError}</small>}
    </div>
    <Dialog open={details} onOpenChange={setDetails}><DialogContent className="phase-dialog post-detail"><DialogTitle>{member.name}</DialogTitle><DialogDescription>{t(post.category ?? 'Training')} · {t(post.region ?? '')}</DialogDescription><PostAuthor member={member} />{photos.length > 0 && <div className="post-detail-photos">{photos.map((src, i) => <Button key={i} variant="ghost" onClick={() => setOpenPhoto(i)} aria-label={`${t('Open photo')} ${i + 1}`}><img src={src} alt={post.text} /></Button>)}</div>}<p>{t(post.text)}</p>{tags}{music}{actions}</DialogContent></Dialog>
    <Dialog open={commentsOpen} onOpenChange={setCommentsOpen}><DialogContent className="phase-dialog"><DialogTitle>{t('Comments')}</DialogTitle><DialogDescription>{post.cloud ? member.name : t('Local preview')}</DialogDescription><div className="post-comments">{comments.isFetching && post.cloud && <p role="status">{t('Loading…')}</p>}{post.cloud ? comments.data?.map(c => <div key={c.id} className="post-comment"><PersonLink id={c.key} name={c.name} avatar={c.avatar} size={28} /><p>{c.text}</p></div>) : interaction.comments?.map((c, i) => <p key={i}><strong>{c.name}</strong> {c.text}</p>)}{!(post.cloud ? comments.data?.length : interaction.comments?.length) && <p>{t('No comments yet.')}</p>}</div>{(actionError || comments.error) && <p role="alert">{actionError || comments.error?.message}</p>}<form className="phase-form" onSubmit={e => { e.preventDefault(); void commentSubmit(); }}><Input aria-label={t('Write a comment…')} placeholder={t('Write a comment…')} required maxLength={500} value={comment} onChange={e => setComment(e.target.value)} /><Button type="submit" disabled={actionBusy}>{t('Add comment')}</Button></form></DialogContent></Dialog>
    <PhotoViewer photos={photos.map(src => ({ src, caption: post.text }))} index={openPhoto} onChange={setOpenPhoto} />
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </article>;
}