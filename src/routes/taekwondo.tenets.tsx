import { createFileRoute } from '@tanstack/react-router';
import { TenetsPage } from '@/components/tenets-page';
export const Route = createFileRoute('/taekwondo/tenets')({
 head: () => ({ meta: [
 { title: 'The Five Tenets of Taekwondo | JustIn Sports' },
 { name: 'description', content: 'Courtesy, integrity, perseverance, self-control and an indomitable spirit — the five tenets that guide every Kheow Bin Taekwondo Academy session.' },
 { property: 'og:title', content: 'The Five Tenets of Taekwondo | JustIn Sports' },
 { property: 'og:description', content: 'Ye-Ui, Yom-Chi, In-Nae, Guk-Gi and Baek-Jeol-Bul-Gul: the principles behind the kicks.' },
 { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
 ] }), component: () => <TenetsPage />,
});
