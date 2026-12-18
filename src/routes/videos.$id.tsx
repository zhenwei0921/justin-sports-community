import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, Bookmark, Check, Heart, Maximize2, MessageCircle, MessageSquareText, Plus, Share2, Loader2, Volume2, VolumeX, Flag, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCommunity, type Member, type Post } from '@/lib/members';
import { findMerchant } from '@/lib/catalog';
import { matchesLocation } from '@/lib/geo';
import { useCommunityText, useDeviceState } from '@/lib/community';
import { useSocial } from '@/lib/social';
import { useAccount } from '@/components/account-provider';
import { Avatar } from '@/components/community-post';
import { PostComments } from '@/components/post-comments';
import { PostSettings } from '@/components/post-settings';
import { addComment, listComments } from '@/lib/posts.functions';
import { reelFeed, reelSeekTime, reelSpeedLocked, reelTime, type ReelMode } from '@/lib/reels';

import { openChat, sendMessage } from '@/lib/inbox.functions';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

export const Route = createFileRoute('/videos/$id')({
  validateSearch: (search: Record<string, unknown>): { author?: string } => typeof search['author'] === 'string' && search['author'] ? { author: search['author'] } : {},
  head: () => ({ meta: [
    { title: 'Watch Video | JustIn Sports' },
    { name: 'description', content: 'Swipe through full-screen sports videos shared in the JustIn Sports community.' },
    { property: 'og:title', content: 'Watch Video | JustIn Sports' },
    { property: 'og:description', content: 'Full-screen sports moments from the JustIn Sports community.' },
    { property: 'og:type', content: 'video.other' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: VideoPage,
});

/** Vertical snap feed: the opened video first, then every other community video; swipe up for the next. */
function VideoPage() {
  const { id } = Route.useParams(); const { author } = Route.useSearch(); const router = useRouter();
  const t = useCommunityText();
  const { posts, findMember } = useCommunity();
  const { followed } = useSocial();
  const [city] = useDeviceState<string>('justin-community-city', '');
  const [mode, setMode] = useState<ReelMode>('foryou');
  const [danmaku, setDanmaku] = useDeviceState<boolean>('justin-reel-danmaku', true);
  const root = useRef<HTMLElement>(null);
  const [sound, setSound] = useState({ muted: true, volume: 1 });
  useEffect(() => {
    try { const saved = JSON.parse(sessionStorage.getItem('justin-reel-sound') ?? 'null') as { muted?: boolean; volume?: number } | null;
      if (saved && typeof saved.muted === 'boolean' && typeof saved.volume === 'number') setSound({ muted: saved.muted, volume: Math.min(1, Math.max(0, saved.volume)) });
    } catch { /* private browsing may disable storage */ }
  }, []);
  function changeSound(next: typeof sound) { setSound(next); try { sessionStorage.setItem('justin-reel-sound', JSON.stringify(next)); } catch { /* session remains in memory */ } }

  const videos = useMemo(() => reelFeed(posts, { mode, openId: id, city, followed, near: matchesLocation, author }), [posts, mode, id, city, followed, author]);
  useEffect(() => { root.current?.scrollTo({ top: 0 }); }, [mode]);
  return <section className="reels" aria-label={t('Videos')} ref={root}>
    <Button variant="outline" size="icon" className="reel-back" aria-label="Back" onClick={() => { if (window.history.length > 1) router.history.back(); else void router.navigate({ to: '/community' }); }}><ArrowLeft /></Button>
    <div className="reel-tabs" role="tablist">
      {(['foryou', 'nearby'] as const).map(m => <button key={m} type="button" role="tab" aria-selected={mode === m} className={mode === m ? 'is-active' : ''} onClick={() => setMode(m)}>{m === 'foryou' ? t('For you') : t('Nearby')}</button>)}
    </div>
    {videos.length ? videos.map(p => <Reel key={`${mode}-${p.id}`} post={p} member={findMember(p.memberId)} sound={sound} onSound={changeSound} danmakuOn={danmaku} onDanmaku={() => setDanmaku(!danmaku)} />)
      : mode === 'nearby' ? <div className="reel reel-empty"><p>{t('No nearby videos yet. Choose a city in Community or try For you.')}</p></div>
      : <div className="reel"><Loader2 className="animate-spin text-background" /></div>}
  </section>;
}

/** Flying comments. Only the reel on screen loads and animates them. */
function Danmaku({ post, active, sent }: { post: Post; active: boolean; sent: string[] }) {
  const load = useServerFn(listComments);
  const cloud = useQuery({ queryKey: ['post-comments', post.id], queryFn: () => load({ data: { postId: post.id } }), enabled: !!post.cloud && active });
  const [local] = useDeviceState<{ comments?: { text: string }[] }>(`justin-post-actions-${post.id}`, {});
  const lines = [...((post.cloud ? cloud.data?.map(c => c.text) : local.comments?.map(c => c.text)) ?? []).filter(text => !sent.includes(text)), ...sent];
  if (!active || !lines.length) return null;
  return <div className="reel-danmaku" aria-hidden>{lines.slice(-24).map((text, i) => <span key={`${i}-${text}`} style={{ top: `${6 + (i % 4) * 7}%`, animationDelay: sent.includes(text) ? '0s' : `${i * 1.8}s` }}>{text}</span>)}</div>;
}

function Reel({ post, member, danmakuOn, onDanmaku, sound, onSound }: { post: Post; member: Member | undefined; danmakuOn: boolean; onDanmaku: () => void; sound: { muted: boolean; volume: number }; onSound: (next: { muted: boolean; volume: number }) => void }) {
  const ref = useRef<HTMLVideoElement>(null); const box = useRef<HTMLElement>(null);
  const social = useSocial(); const { requireAccount, actor, account } = useAccount(); const t = useCommunityText();
  const [hearts, setHearts] = useState<number[]>([]); const [open, setOpen] = useState(false); const [commentsOpen, setCommentsOpen] = useState(false);
  const [active, setActive] = useState(false); const [fast, setFast] = useState(false); const [landscape, setLandscape] = useState(false); const [busy, setBusy] = useState(false);
  const liked = social.liked.includes(post.id); const saved = social.saved.includes(post.id);
  const following = !!member && social.followed.includes(member.id); const own = !!member && member.id === actor;
  const press = useRef<number>(0); const longPressed = useRef(false);
  const wakeOnly = useRef(false);
  const singleTap = useRef<number>(0); const lastTap = useRef(0); const start = useRef({ x: 0, y: 0 }); const moved = useRef(false); const locked = useRef(false);
  const idle = useRef<number>(0); const audio = useRef<HTMLAudioElement>(null);
  const [speedLocked, setSpeedLocked] = useState(false);
  const [pure, setPure] = useState(false); const [horizontal, setHorizontal] = useState(false);
  const [duration, setDuration] = useState(0); const [position, setPosition] = useState(0); const [seeking, setSeeking] = useState(false);
  const [draft, setDraft] = useState(''); const [sent, setSent] = useState<string[]>([]); const [reportOpen, setReportOpen] = useState(false); const [reason, setReason] = useState(''); const [receipt, setReceipt] = useState('');
  const [interaction, setInteraction] = useDeviceState<{ comments?: { name: string; text: string }[] }>(`justin-post-actions-${post.id}`, {});
  const cache = useQueryClient(); const comment = useServerFn(addComment); const chat = useServerFn(openChat); const message = useServerFn(sendMessage);
  const comments = useMutation({ mutationFn: async (text: string) => {
    if (post.cloud) await comment({ data: { postId: post.id, identity: actor, text } });
    else setInteraction({ ...interaction, comments: [...interaction.comments ?? [], { name: account?.profile.name ?? '', text }] });
    return text;
  }, onSuccess: text => { setSent(items => [...items, text]); setDraft(''); if (!danmakuOn) onDanmaku(); void cache.invalidateQueries({ queryKey: ['post-comments', post.id] }); void cache.invalidateQueries({ queryKey: ['cloud-posts'] }); } });
  const report = useMutation({ mutationFn: async () => {
    const thread = await chat({ data: { identity: actor, recipient: 'justin-sports' } });
    return message({ data: { identity: actor, threadId: thread.id, text: `[Lin Yu AI enquiry] [Reel report] ${location.origin}/videos/${post.id}\n${reason.trim()}` } });
  }, onSuccess: result => { setReceipt(result.id); void cache.invalidateQueries({ queryKey: ['enquiries'] }); } });
  function wake() { setPure(false); window.clearTimeout(idle.current); if (horizontal && active && !commentsOpen && !reportOpen) idle.current = window.setTimeout(() => { if (!longPressed.current && !(box.current?.contains(document.activeElement) && document.activeElement?.matches('input,textarea'))) setPure(true); }, 5000); }
  useEffect(() => { const update = () => setHorizontal(window.matchMedia('(orientation: landscape)').matches); update(); window.addEventListener('resize', update); return () => window.removeEventListener('resize', update); }, []);
  useEffect(() => { wake(); return () => window.clearTimeout(idle.current); }, [horizontal, active, commentsOpen, reportOpen]);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    v.muted = sound.muted || !!post.audio; v.volume = sound.volume; if (active && !sound.muted) void v.play().catch(() => {});
    if (audio.current) { audio.current.muted = sound.muted; audio.current.volume = sound.volume; if (active && !v.paused) void audio.current.play().catch(() => {}); }
  }, [sound, active, post.audio]);
  useEffect(() => { if (!active) { locked.current = false; setSpeedLocked(false); setFast(false); setPure(false); audio.current?.pause(); window.clearTimeout(press.current); window.clearTimeout(singleTap.current); } }, [active]);
  useEffect(() => () => { window.clearTimeout(press.current); window.clearTimeout(singleTap.current); audio.current?.pause(); }, []);

  useEffect(() => {
    const v = ref.current; if (!v) return;
    const io = new IntersectionObserver(([e]) => { setActive(!!e?.isIntersecting); if (e?.isIntersecting) void v.play().catch(() => {}); else { v.pause(); v.playbackRate = 1; } }, { threshold: 0.6 });
    io.observe(v); return () => io.disconnect();
  }, []);
  async function react(kind: 'like' | 'save', force?: boolean) {
    if (!requireAccount()) return;
    const now = kind === 'like' ? liked : saved;
    if (force && now) return;
    try { await social.change(kind, post.id, !now); } catch { /* keep feed playing */ }
  }
  async function follow() {
    if (!member || !requireAccount() || busy) return; setBusy(true);
    try { await social.change('follow', member.id, !following); } catch { /* keep feed playing */ } finally { setBusy(false); }
  }
  // Gesture refs survive rerenders; scrolling cancels both the hold and tap.
  const down = (e: React.PointerEvent<HTMLVideoElement>) => {
    wake(); start.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); moved.current = false; longPressed.current = false;
    window.clearTimeout(press.current);
    press.current = window.setTimeout(() => { window.clearTimeout(singleTap.current); longPressed.current = true; const v = ref.current; if (v) { v.playbackRate = 2; void v.play().catch(() => {}); setFast(true); } }, 280);
  };
  const move = (e: React.PointerEvent<HTMLVideoElement>) => {
    if (longPressed.current) { if (reelSpeedLocked(start.current.y, e.clientY)) { locked.current = true; setSpeedLocked(true); setFast(true); } }
    else if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 12) { moved.current = true; window.clearTimeout(press.current); }
  };
  const up = (e?: React.PointerEvent<HTMLVideoElement>) => {
    if (e && moved.current && !longPressed.current && !locked.current && Math.abs(start.current.y - e.clientY) > 60) {
      const parent = box.current?.parentElement; if (parent) parent.scrollBy({ top: (start.current.y > e.clientY ? 1 : -1) * parent.clientHeight, behavior: 'smooth' });
    } window.clearTimeout(press.current); if (!locked.current) { if (ref.current) ref.current.playbackRate = 1; setFast(false); } };
  const cancel = () => { moved.current = true; up(); };
  function tap(e: React.MouseEvent) {
    e.preventDefault(); const wasPure = pure || wakeOnly.current; wakeOnly.current = false; wake();
    if (longPressed.current || moved.current) { longPressed.current = false; return; }
    if (wasPure) return;
    if (locked.current) { locked.current = false; setSpeedLocked(false); if (ref.current) ref.current.playbackRate = 1; setFast(false); return; }
    const now = Date.now();
    if (lastTap.current && now - lastTap.current < 250) {
      window.clearTimeout(singleTap.current); lastTap.current = 0;
      setHearts(h => [...h, now]); window.setTimeout(() => setHearts(h => h.filter(x => x !== now)), 800); void react('like', true);
    } else {
      lastTap.current = now; window.clearTimeout(singleTap.current);
      singleTap.current = window.setTimeout(() => { lastTap.current = 0; const v = ref.current; if (v) { if (v.paused) void v.play().catch(() => {}); else v.pause(); } }, 250);
    }
  }
  function seek(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect(); setPosition(reelSeekTime((e.clientX - rect.left) / rect.width, duration));
  }
  function finishSeek(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect(); const time = reelSeekTime((e.clientX - rect.left) / rect.width, duration);
    setPosition(time); setSeeking(false); if (ref.current && duration > 0) { ref.current.currentTime = time; void ref.current.play().catch(() => {}); } wake();
  }
  const { allMembers } = useCommunity();
  const description = post.text.split(/(@[\p{L}\p{N}_.-]+|#[\p{L}\p{N}_-]+)/gu).map((part, index) => {
    const person = part.startsWith('@') ? allMembers.find(m => m.handle.replace(/^@/, '').toLowerCase() === part.slice(1).toLowerCase() || m.id === part.slice(1)) : undefined;
    const merchant = part.startsWith('@') ? findMerchant(part.slice(1)) : undefined;
    if (merchant || person) { const id = merchant?.id ?? person?.id ?? ''; return <Link key={index} to={merchant || findMerchant(id) ? '/merchants/$id' : '/members/$id'} params={{ id }}>{part}</Link>; }
    if (part.startsWith('#')) return <Link key={index} to="/search" search={{ q: part.slice(1) }}>{part}</Link>;
    return part;
  });
  async function rotate() {
    const el = box.current; if (!el) return;
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); screen.orientation?.unlock?.(); return; }
      await el.requestFullscreen(); await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape');
    } catch { /* fullscreen or rotation lock is not available on this device */ }
  }
  const share = () => { const url = `${location.origin}/videos/${post.id}`; if (navigator.share) void navigator.share({ url }).catch(() => {}); else void navigator.clipboard?.writeText(url); };
  return <article className="reel" ref={box} data-pure={pure ? 'true' : undefined} onPointerDownCapture={() => { wakeOnly.current = pure; wake(); }} onPointerMoveCapture={wake} data-comments={commentsOpen ? 'open' : undefined}>
    <video ref={ref} className={landscape ? 'is-landscape' : undefined} src={post.video} poster={post.videoPoster ?? post.photos?.[0] ?? post.image} loop playsInline preload="metadata" muted={sound.muted || !!post.audio} onTimeUpdate={e => { if (!seeking) setPosition(e.currentTarget.currentTime); if (audio.current && Number.isFinite(audio.current.duration) && audio.current.duration > 0) { const time = e.currentTarget.currentTime % audio.current.duration; if (Math.abs(audio.current.currentTime - time) > .4) audio.current.currentTime = time; } }} onRateChange={e => { if (audio.current) { audio.current.playbackRate = e.currentTarget.playbackRate; audio.current.currentTime = e.currentTarget.currentTime; } }} onPlay={() => { if (audio.current) void audio.current.play().catch(() => {}); }} onPause={() => audio.current?.pause()} onSeeked={e => { if (audio.current) audio.current.currentTime = e.currentTarget.currentTime; }}
      onLoadedMetadata={e => { setLandscape(e.currentTarget.videoWidth > e.currentTarget.videoHeight); setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0); }}
      onClick={tap} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onPointerLeave={cancel} onContextMenu={e => e.preventDefault()} />
    {post.audio && <audio ref={audio} src={active ? post.audio : undefined} loop preload="none" muted={sound.muted} />}
    {fast && <span className="reel-fast" role="status">{speedLocked ? '2x Locked · Tap to reset' : '2x ▶▶ · Slide up to lock'}</span>}
    {danmakuOn && <Danmaku post={post} active={active} sent={sent} />}
    {hearts.map(h => <Heart key={h} size={96} fill="currentColor" className="reel-heart" />)}
    <div className="reel-side">
      <button type="button" aria-label="Like" aria-pressed={liked} className={liked ? 'liked' : ''} onClick={() => void react('like')}><Heart size={30} /><span>{post.likes}</span></button>
      <button type="button" aria-label="Comments" onClick={() => { if (requireAccount()) setCommentsOpen(true); }}><MessageCircle size={30} /><span>{post.commentCount ?? 0}</span></button>
      <button type="button" aria-label="Save" aria-pressed={saved} className={saved ? 'saved' : ''} onClick={() => void react('save')}><Bookmark size={29} /></button>
      <button type="button" aria-label="Share" onClick={share}><Share2 size={28} /></button>
      <button type="button" aria-label={t('Danmaku')} aria-pressed={danmakuOn} className={danmakuOn ? 'on' : ''} onClick={onDanmaku}><MessageSquareText size={28} /></button>
      <button type="button" aria-label="Report" onClick={() => { if (requireAccount()) { setReceipt(''); setReportOpen(true); } }}><Flag size={26} /></button>
      {landscape && <button type="button" aria-label={t('Landscape')} onClick={() => void rotate()}><Maximize2 size={26} /></button>}
      {member && post.cloud && <span className="reel-owner"><PostSettings post={post} saved={saved} onSave={() => void react('save')} /></span>}
    </div>
    <div className="reel-info">
      {member && <div className="reel-author">
        <Link to={findMerchant(member.id) ? '/merchants/$id' : '/members/$id'} params={{ id: member.id }} aria-label={member.name}><Avatar member={member} size={36} /><strong>{member.name}</strong></Link>
        {!own && <button type="button" className={`reel-follow${following ? ' is-following' : ''}`} aria-pressed={following} disabled={busy} onClick={() => void follow()}>{following ? <><Check size={14} />{t('Following')}</> : <><Plus size={14} />{t('Follow')}</>}</button>}
      </div>}
      {post.text && <p className={open ? 'open' : ''} onClick={() => setOpen(o => !o)}>{description}</p>}
      {post.tags?.filter(tag => tag.kind === 'merchant').map(tag => <Link className="reel-tag" key={tag.id} to="/merchants/$id" params={{ id: tag.id }}>@{findMerchant(tag.id)?.name ?? tag.id}</Link>)}
      <button type="button" className="reel-music" aria-label={sound.muted ? 'Unmute audio' : 'Mute audio'} aria-pressed={!sound.muted} onClick={() => onSound({ ...sound, muted: !sound.muted })}>
        <span className={active && !sound.muted ? 'reel-disc spinning' : 'reel-disc'}>♫</span><span className="reel-music-window"><span>{post.audioName || `Original sound · ${member?.name ?? 'JustIn Sports'}`}</span></span>{sound.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
      </button>
      <label className="reel-volume">Volume<input aria-label="Audio volume" type="range" min="0" max="1" step="0.05" value={sound.volume} onChange={e => onSound({ muted: Number(e.target.value) === 0, volume: Number(e.target.value) })} /></label>
      <form className="reel-quick-comment" onSubmit={e => { e.preventDefault(); if (draft.trim() && requireAccount()) comments.mutate(draft.trim()); }}>
        <input aria-label="Send a danmaku" placeholder="Send a danmaku…" maxLength={500} value={draft} onChange={e => setDraft(e.target.value)} onFocus={() => { if (!requireAccount()) return; wake(); }} />
        <button type="submit" aria-label="Send danmaku" disabled={comments.isPending || !draft.trim()}><Send size={18} /></button>
      </form>
      {comments.error && <p role="alert">{comments.error.message}</p>}
    </div>
    <div className={`reel-seek${seeking ? ' is-seeking' : ''}`} role="slider" aria-label="Video progress" aria-valuemin={0} aria-valuemax={duration} aria-valuenow={position} aria-valuetext={`${reelTime(position)} / ${reelTime(duration)}`} tabIndex={0}
      onPointerDown={e => { if (!duration) return; e.currentTarget.setPointerCapture(e.pointerId); setSeeking(true); seek(e); }} onPointerMove={e => { if (seeking) seek(e); }} onPointerUp={finishSeek} onPointerCancel={() => setSeeking(false)}
      onKeyDown={e => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) { e.preventDefault(); const time = reelSeekTime((e.key === 'Home' ? 0 : e.key === 'End' ? duration : position + (e.key === 'ArrowLeft' ? -5 : 5)) / duration, duration); setPosition(time); if (ref.current && duration > 0) ref.current.currentTime = time; wake(); } }}>
      <span className="reel-seek-track"><span style={{ width: `${duration ? position / duration * 100 : 0}%` }} /></span>
      {seeking && <output className="reel-seek-time">{reelTime(position)} / {reelTime(duration)}</output>}
    </div>
    <Dialog open={reportOpen} onOpenChange={setReportOpen}><DialogContent className="phase-dialog"><DialogTitle>Report Reel</DialogTitle><DialogDescription>Your report is sent to JustIn Sports management Enquiries.</DialogDescription>
      {receipt ? <p role="status">Report submitted · {receipt}</p> : <form onSubmit={e => { e.preventDefault(); if (requireAccount() && reason.trim()) report.mutate(); }}><textarea aria-label="Report reason" required maxLength={1200} placeholder="Describe the issue…" value={reason} onChange={e => setReason(e.target.value)} />{report.error && <p role="alert">{report.error.message}</p>}<Button type="submit" disabled={report.isPending || !reason.trim()}>Submit report</Button></form>}
    </DialogContent></Dialog>
    {member && <PostComments post={post} member={member} open={commentsOpen} onOpenChange={setCommentsOpen} sheet />}
  </article>;
}
