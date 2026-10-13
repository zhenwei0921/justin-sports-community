import { createFileRoute } from '@tanstack/react-router';
import { ClubPage } from '@/components/sports-site';
export const Route = createFileRoute('/running')({
 head: () => ({ meta: [
 { title: 'JustIn Running Club | Your Pace. Our People.' },
 { name: 'description', content: 'Share the road with JustIn Running Club. A community for shared kilometres, new friendships and a love of running.' },
 { property: 'og:title', content: 'JustIn Running Club | JustIn Sports' },
 { property: 'og:description', content: 'Different paces. One crew. Find your running community with JustIn Sports.' },
 { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
 ] }), component: () => <ClubPage id="running" />,
});