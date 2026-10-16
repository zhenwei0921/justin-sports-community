import { createFileRoute } from '@tanstack/react-router';
import { ClubPage } from '@/components/sports-site';
export const Route = createFileRoute('/sports/$id')({
  head: () => ({ meta: [
    { title: 'Sport | JustIn Sports' },
    { name: 'description', content: 'Learn about this sport and find clubs, academies and events on JustIn Sports.' },
    { property: 'og:title', content: 'Sport | JustIn Sports' },
    { property: 'og:description', content: 'Clubs, academies and events for this sport.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: function SportRoute() { const { id } = Route.useParams(); return <ClubPage id={id} />; },
});
