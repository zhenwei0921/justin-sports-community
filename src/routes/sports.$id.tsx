import { createFileRoute, notFound } from '@tanstack/react-router';
import { ClubPage } from '@/components/sports-site';
import { sports } from '@/lib/catalog';
export const Route = createFileRoute('/sports/$id')({
  beforeLoad: ({ params }) => { if (!sports.some(s => s.id === params.id)) throw notFound(); },
  head: ({ params }) => {
    const sport = sports.find(s => s.id === params.id);
    const title = `${sport?.name ?? 'Sport'} | JustIn Sports`;
    return { meta: [
    { title },
    { name: 'description', content: `Explore ${sport?.name ?? 'sports'} and find its clubs, academies and community on JustIn Sports.` },
    { property: 'og:title', content: title },
    { property: 'og:description', content: `Discover the ${sport?.name ?? 'sports'} community, clubs and academies.` },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
    ...(sport?.image?.startsWith('https://') ? [{ property: 'og:image', content: sport.image }, { name: 'twitter:image', content: sport.image }] : []),
  ] }; },
  component: function SportRoute() { const { id } = Route.useParams(); return <ClubPage id={id} />; },
});
