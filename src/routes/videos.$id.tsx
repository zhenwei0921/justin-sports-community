import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, Bookmark, Check, Heart, Maximize2, MessageCircle, MessageSquareText, Plus, Share2, Loader2 } from 'lucide-react';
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
import { listComments } from '@/lib/posts.functions';
import { reelFeed, type ReelMode } from '@/lib/reels';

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
  const videos = useMemo(() => reelFeed(posts, { mode, openId: id, city, followed, near: matchesLocation, author }), [posts, mode, id, city, followed, author]);
  useEffect(() => { root.current?.scrollTo({ top: 0 }); }, [mode]);
  return <section className="reels" aria-label={t('Videos')} ref={root}>
    <Button variant="outline" size="icon" className="reel-back" aria-label="Back" onClick={() => { if (window.history.length > 1) router.history.back(); else void router.navigate({ to: '/community' }); }}><ArrowLeft /></Button>
    <div className="reel-tabs" role="tablist">
      {(['foryou', 'nearby'] as const).map(m => <button key={m} type="button" role="tab" aria-selected={mode === m} className={mode === m ? 'is-active' : ''} onClick={() => setMode(m)}>{m === 'foryou' ? t('For you') : t('Nearby')}</button>)}
    </div>
    {videos.length ? videos.map(p => <Reel key={`${mode}-${p.id}`} post={p} member={findMember(p.memberId)} danmakuOn={danmaku} onDanmaku={() => setDanmaku(!danmaku)} />)
      : mode === 'nearby' ? <div className="reel reel-empty"><p>{t('No nearby videos yet. Choose a city in Community or try For you.')}</p></div>
      : <div className="reel"><Loader2 className="animate-spin text-background" /></div>}
  </section>;
}

/** Flying comments. Only the reel on screen loads and animates them. */
function Danmaku({ post, active }: { post: Post; active: boolean }) {
  const load = useServerFn(listComments);
  const cloud = useQuery({ queryKey: ['post-comments', post.id], queryFn: () => load({ data: { postId: post.id } }), enabled: !!post.cloud && active });
  const [local] = useDeviceState<{ comments?: { text: string }[] }>(`justin-post-actions-${post.id}`, {});
  const lines = (post.cloud ? cloud.data?.map(c => c.text) : local.comments?.map(c => c.text) ?? []) ?? [];
  if (!active || !lines.length) return null;
  return <div className="reel-danmaku" aria-hidden>{lines.slice(-24).map((text, i) => <span key={`${i}-${text}`} style={{ top: `${6 + (i % 4) * 7}%`, animationDelay: `${i * 1.8}s` }}>{text}</span>)}</div>;
}

function Reel({ post, member, danmakuOn, onDanmaku }: { post: Post; member: Member | undefined; danmakuOn: boolean; onDanmaku: () => void }) {
  const ref = useRef<HTMLVideoElement>(null); const box = useRef<HTMLElement>(null);
  const social = useSocial(); const { requireAccount, actor } = useAccount(); const t = useCommunityText();
  const [hearts, setHearts] = useState<number[]>([]); const [open, setOpen] = useState(false); const [commentsOpen, setCommentsOpen] = useState(false);
  const [active, setActive] = useState(false); const [fast, setFast] = useState(false); const [landscape, setLandscape] = useState(false); const [busy, setBusy] = useState(false);
  const liked = social.liked.includes(post.id); const saved = social.saved.includes(post.id);
  const following = !!member && social.followed.includes(member.id); const own = !!member && member.id === actor;
  const press = useRef<number>(0); const longPressed = useRef(false);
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
  // Long press = 2x speed while held; a quick double tap = like; a single tap = pause/play.
  const down = () => { longPressed.current = false; window.clearTimeout(press.current); press.current = window.setTimeout(() => { const v = ref.current; if (!v) return; longPressed.current = true; v.playbackRate = 2; setFast(true); }, 450); };
  const up = () => { window.clearTimeout(press.current); const v = ref.current; if (v && v.playbackRate !== 1) v.playbackRate = 1; setFast(false); };
  let lastTap = 0;
  function tap(e: React.MouseEvent) {
    e.preventDefault();
    if (longPressed.current) { longPressed.current = false; return; }
    const now = Date.now();
    if (now - lastTap < 300) { setHearts(h => [...h, now]); setTimeout(() => setHearts(h => h.filter(x => x !== now)), 800); void react('like', true); }
    else { const v = ref.current; setTimeout(() => { if (Date.now() - now >= 300 && v) { if (v.paused) void v.play(); else v.pause(); } }, 310); }
    lastTap = now;
  }
  async function rotate() {
    const el = box.current; if (!el) return;
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); screen.orientation?.unlock?.(); return; }
      await el.requestFullscreen(); await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape');
    } catch { /* fullscreen or rotation lock is not available on this device */ }
  }
  const share = () => { const url = `${location.origin}/posts/${post.id}`; if (navigator.share) void navigator.share({ url }).catch(() => {}); else void navigator.clipboard?.writeText(url); };
  return <article className="reel" ref={box} data-comments={commentsOpen ? 'open' : undefined}>
    <video ref={ref} className={landscape ? 'is-landscape' : undefined} src={post.video} poster={post.videoPoster ?? post.photos?.[0] ?? post.image} loop playsInline preload="metadata"
      onLoadedMetadata={e => setLandscape(e.currentTarget.videoWidth > e.currentTarget.videoHeight)}
      onClick={tap} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} onContextMenu={e => e.preventDefault()} />
    {fast && <span className="reel-fast" role="status">2x ▶▶</span>}
    {danmakuOn && <Danmaku post={post} active={active} />}
    {hearts.map(h => <Heart key={h} size={96} fill="currentColor" className="reel-heart" />)}
    <div className="reel-side">
      <button type="button" aria-label="Like" aria-pressed={liked} className={liked ? 'liked' : ''} onClick={() => void react('like')}><Heart size={30} /><span>{post.likes}</span></button>
      <button type="button" aria-label="Comments" onClick={() => { if (requireAccount()) setCommentsOpen(true); }}><MessageCircle size={30} /><span>{post.commentCount ?? 0}</span></button>
      <button type="button" aria-label="Save" aria-pressed={saved} className={saved ? 'saved' : ''} onClick={() => void react('save')}><Bookmark size={29} /></button>
      <button type="button" aria-label="Share" onClick={share}><Share2 size={28} /></button>
      <button type="button" aria-label={t('Danmaku')} aria-pressed={danmakuOn} className={danmakuOn ? 'on' : ''} onClick={onDanmaku}><MessageSquareText size={28} /></button>
      {landscape && <button type="button" aria-label={t('Landscape')} onClick={() => void rotate()}><Maximize2 size={26} /></button>}
      {member && post.cloud && <span className="reel-owner"><PostSettings post={post} saved={saved} onSave={() => void react('save')} /></span>}
    </div>
    <div className="reel-info">
      {member && <div className="reel-author">
        <Link to={findMerchant(member.id) ? '/merchants/$id' : '/members/$id'} params={{ id: member.id }} aria-label={member.name}><Avatar member={member} size={36} /><strong>{member.name}</strong></Link>
        {!own && <button type="button" className={`reel-follow${following ? ' is-following' : ''}`} aria-pressed={following} disabled={busy} onClick={() => void follow()}>{following ? <><Check size={14} />{t('Following')}</> : <><Plus size={14} />{t('Follow')}</>}</button>}
      </div>}
      {post.text && <p className={open ? 'open' : ''} onClick={() => setOpen(o => !o)}>{post.text}</p>}
    </div>
    {member && <PostComments post={post} member={member} open={commentsOpen} onOpenChange={setCommentsOpen} sheet />}
  </article>;
}
