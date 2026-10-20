import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowLeft, Film } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCommunity } from '@/lib/members';
import { useCommunityText } from '@/lib/community';
export const Route = createFileRoute('/community_/videos')({
  validateSearch: (search: Record<string, unknown>): { post?: string } => typeof search['post'] === 'string' ? { post: search['post'] } : {},
  head: () => ({ meta: [
    { title: 'Community Videos | JustIn Sports' },
    { name: 'description', content: 'Watch sports lifestyle videos from the JustIn Sports community.' },
    { property: 'og:title', content: 'Community Videos | JustIn Sports' },
    { property: 'og:description', content: 'Movement, training and community moments in video.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: VideosPage,
});
function VideosPage() {
  const t = useCommunityText(); const { posts } = useCommunity(); const { post } = Route.useSearch();
  const videos = posts.filter(p => p.video).sort((a, b) => Number(b.id === post) - Number(a.id === post));
  const [failed, setFailed] = useState<string[]>([]);
  return <section className="site-container video-page"><Button variant="outline" asChild><Link to="/community"><ArrowLeft />{t('Back to community')}</Link></Button><h1 className="section-heading">{t('Videos')}</h1>{videos.length ? <div className="community-video-track">{videos.map(p => <article className="community-video" key={p.id}><video src={p.video} controls playsInline preload="metadata" onError={() => setFailed(previous => [...previous, p.id])} /><p>{p.text}</p>{p.audio && <audio src={p.audio} controls preload="none" />}{failed.includes(p.id) && <p role="alert">{t('Playback unavailable')}</p>}</article>)}</div> : <div className="arena-empty"><Film size={42} /><h2>{t('No videos yet.')}</h2></div>}</section>;
}
