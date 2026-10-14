import { createFileRoute } from '@tanstack/react-router';
import { ClubPage } from '@/components/sports-site';

export const Route = createFileRoute('/cycling')({
  head: () => ({ meta: [
    { title: 'JustIn Cycling Club | New Roads. Good Company.' },
    { name: 'description', content: 'Discover JustIn Cycling Club. Social rides, safe riding essentials and new adventures with a community on two wheels.' },
    { property: 'og:title', content: 'JustIn Cycling Club | JustIn Sports' },
    { property: 'og:description', content: 'Two wheels. One crew. Share the road and find your cycling community with JustIn Sports.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: () => <ClubPage id="cycling" />,
});