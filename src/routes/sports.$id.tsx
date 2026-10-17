import { createFileRoute } from '@tanstack/react-router';
import { ClubPage } from '@/components/sports-site';
import { sports } from '@/lib/catalog';
export const Route = createFileRoute('/sports/$id')({
  head: ({ params }) => {
    const sport = sports.find(s => s.id === params.id);
    const title = `${sport?.name ?? 'Sport'} | JustIn Sports`;
    return { meta: [
    { title },
    { name: 'description', content: 'Learn about this sport and find clubs, academies and events on JustIn Sports.' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: 'Clubs, academies and events for this sport.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
    ...(sport?.image?.startsWith('https://') ? [{ property: 'og:image', content: sport.image }, { name: 'twitter:image', content: sport.image }] : []),
  ] }; },
  component: function SportRoute() { const { id } = Route.useParams(); return <ClubPage id={id} />; },
});
