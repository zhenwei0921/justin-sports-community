import { createFileRoute } from '@tanstack/react-router';
import { ClubPage } from '@/components/sports-site';
export const Route = createFileRoute('/fitness')({
 head: () => ({ meta: [
 { title: 'JustIn Fitness Club | Stronger Together.' },
 { name: 'description', content: 'Build strength and connections at JustIn Fitness Club. A community that shares the effort and celebrates progress together.' },
 { property: 'og:title', content: 'JustIn Fitness Club | JustIn Sports' },
 { property: 'og:description', content: 'Strength, conditioning, mobility and community. Find people who lift you up.' },
 { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
 ] }), component: () => <ClubPage id="fitness" />,
});