import { createFileRoute } from '@tanstack/react-router';
import { LinYuAlbum } from '@/components/lin-yu-album';
export const Route = createFileRoute('/lin-yu')({
  head: () => ({ meta: [
    { title: 'Lin Yu Album | JustIn Sports Brand Ambassador' },
    { name: 'description', content: 'Every photo of JustIn Sports brand ambassador Lin Yu — lifestyle, Taekwondo, Badminton, Running, Fitness and Cycling.' },
    { property: 'og:title', content: 'Lin Yu. 林雨 — Official Album' },
    { property: 'og:description', content: 'The complete photo collection of JustIn Sports brand ambassador Lin Yu.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: LinYuAlbum,
});
