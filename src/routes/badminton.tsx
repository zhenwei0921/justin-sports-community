import { createFileRoute } from '@tanstack/react-router';
import { ClubPage } from '@/components/sports-site';
export const Route = createFileRoute('/badminton')({
 head: () => ({ meta: [
 { title: 'JustIn Badminton Club | Good Rallies. Better Company.' },
 { name: 'description', content: 'Discover JustIn Badminton Club, a community brought together by friendly rallies, doubles and a love of the game.' },
 { property: 'og:title', content: 'JustIn Badminton Club | JustIn Sports' },
 { property: 'og:description', content: 'Come for the rallies. Stay for the people. Find your badminton community.' },
 { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
 ] }), component: () => <ClubPage id="badminton" />,
});