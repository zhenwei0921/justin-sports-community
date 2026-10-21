import { createFileRoute } from '@tanstack/react-router';
import { CommunityFeed } from '@/components/community-feed';
export const Route = createFileRoute('/community')({
  validateSearch: (search: Record<string, unknown>): { post?: string } => typeof search['post'] === 'string' ? { post: search['post'] } : {},
  head: () => ({ meta: [
    { title: 'Community — Explore your crew | JustIn Sports' },
    { name: 'description', content: 'Explore sports lifestyle, nutrition, gear and recovery posts. Find your people, follow creators and discover your local community.' },
    { property: 'og:title', content: 'Community — Explore your crew | JustIn Sports' },
    { property: 'og:description', content: 'Sports, lifestyle and shared moments from the JustIn Sports community.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: CommunityPage,
});
function CommunityPage() { const { post } = Route.useSearch(); return <CommunityFeed {...(post ? { selectedPost: post } : {})} />; }
