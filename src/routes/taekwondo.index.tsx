import { createFileRoute } from '@tanstack/react-router';
import { ClubPage } from '@/components/sports-site';
export const Route = createFileRoute('/taekwondo/')({
 head: () => ({ meta: [
 { title: 'Kheow Bin Taekwondo Academy | JustIn Sports' },
 { name: 'description', content: 'Taekwondo training for children and teenagers aged 5–18. Explore Basic, Poomsae, Kyorugi and Fitness at Kheow Bin Taekwondo Academy.' },
 { property: 'og:title', content: 'Kheow Bin Taekwondo Academy | JustIn Sports' },
 { property: 'og:description', content: 'Confidence, discipline and movement for ages 5–18. Basic, Poomsae, Kyorugi and Fitness.' },
 { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
 ] }), component: () => <ClubPage id="taekwondo" />,
});
