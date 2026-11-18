import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCommunity } from '@/lib/members';
import { useCommunityText } from '@/lib/community';

export const Route = createFileRoute('/videos/$id')({
  head: () => ({ meta: [
    { title: 'Watch Video | JustIn Sports' },
    { name: 'description', content: 'Watch a full-screen sports video shared in the JustIn Sports community.' },
    { property: 'og:title', content: 'Watch Video | JustIn Sports' },
    { property: 'og:description', content: 'Full-screen sports moments from the JustIn Sports community.' },
    { property: 'og:type', content: 'video.other' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: VideoPage,
});

function VideoPage() {
  const { id } = Route.useParams();
  const t = useCommunityText();
  const { posts } = useCommunity();
  const post = posts.find(p => p.id === id && p.video);
  const cover = post?.photos?.[0] ?? post?.image;
  return <section className="video-full">
    <div className="video-full-bar"><Button variant="outline" asChild><Link to="/community/videos" search={{ post: id }}><ArrowLeft />{t('Videos')}</Link></Button></div>
    {post?.video
      ? <><video className="video-full-player" src={post.video} poster={cover} controls autoPlay playsInline />{post.text && <p className="video-full-caption">{post.text}</p>}</>
      : <p className="video-full-caption"><Loader2 className="inline animate-spin" size={18} /> {t('Videos')}…</p>}
  </section>;
}
