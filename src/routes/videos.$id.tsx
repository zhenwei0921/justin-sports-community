import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Heart, MessageCircle, Share2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCommunity, type Member, type Post } from '@/lib/members';
import { findMerchant } from '@/lib/catalog';
import { useCommunityText } from '@/lib/community';
import { useSocial } from '@/lib/social';
import { useAccount } from '@/components/account-provider';
import { Avatar } from '@/components/community-post';
import { PostComments } from '@/components/post-comments';

export const Route = createFileRoute('/videos/$id')({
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
  const { id } = Route.useParams();
  const t = useCommunityText();
  const { posts, findMember } = useCommunity();
  const videos = posts.filter(p => p.video).sort((a, b) => Number(b.id === id) - Number(a.id === id));
  return <section className="reels" aria-label={t('Videos')}>
    <Button variant="outline" size="icon" className="reel-back" asChild><Link to="/community/videos" search={{ post: id }} aria-label="Back"><ArrowLeft /></Link></Button>
    {videos.length ? videos.map(p => <Reel key={p.id} post={p} member={findMember(p.memberId)} />) : <div className="reel"><Loader2 className="animate-spin text-background" /></div>}
  </section>;
}

function Reel({ post, member }: { post: Post; member: Member | undefined }) {
  const ref = useRef<HTMLVideoElement>(null);
  const social = useSocial(); const { requireAccount } = useAccount();
  const [hearts, setHearts] = useState<number[]>([]); const [open, setOpen] = useState(false); const [commentsOpen, setCommentsOpen] = useState(false);
  const liked = social.liked.includes(post.id);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) void v.play().catch(() => {}); else v.pause(); }, { threshold: 0.6 });
    io.observe(v); return () => io.disconnect();
  }, []);
  async function like(force?: boolean) {
    if (!requireAccount()) return;
    if (force && liked) return;
    try { await social.change('like', post.id, !liked); } catch { /* keep feed playing */ }
  }
  let lastTap = 0;
  function tap(e: React.MouseEvent) {
    const now = Date.now();
    if (now - lastTap < 300) { setHearts(h => [...h, now]); setTimeout(() => setHearts(h => h.filter(x => x !== now)), 800); void like(true); }
    else { const v = ref.current; setTimeout(() => { if (Date.now() - now >= 300 && v) { if (v.paused) void v.play(); else v.pause(); } }, 310); }
    lastTap = now; e.preventDefault();
  }
  const share = () => { const url = `${location.origin}/posts/${post.id}`; if (navigator.share) void navigator.share({ url }).catch(() => {}); else void navigator.clipboard?.writeText(url); };
  return <article className="reel">
    <video ref={ref} src={post.video} poster={post.videoPoster ?? post.photos?.[0] ?? post.image} loop playsInline preload="metadata" onClick={tap} />
    {hearts.map(h => <Heart key={h} size={96} fill="currentColor" className="reel-heart" />)}
    <div className="reel-side">
      {member && (findMerchant(member.id) ? <Link to="/merchants/$id" params={{ id: member.id }} aria-label={member.name}><Avatar member={member} size={44} /></Link> : <Link to="/members/$id" params={{ id: member.id }} aria-label={member.name}><Avatar member={member} size={44} /></Link>)}
      <button type="button" aria-label="Like" aria-pressed={liked} className={liked ? 'liked' : ''} onClick={() => void like()}><Heart size={30} /><span>{post.likes}</span></button>
      <button type="button" aria-label="Comments" onClick={() => { if (requireAccount()) { ref.current?.pause(); setCommentsOpen(true); } }}><MessageCircle size={30} /><span>{post.commentCount ?? 0}</span></button>
      <button type="button" aria-label="Share" onClick={share}><Share2 size={28} /></button>
    </div>
    <div className="reel-info">{member && <strong>{member.name}</strong>}{post.text && <p className={open ? 'open' : ''} onClick={() => setOpen(o => !o)}>{post.text}</p>}</div>
    {member && <PostComments post={post} member={member} open={commentsOpen} onOpenChange={setCommentsOpen} sheet />}
  </article>;
}
