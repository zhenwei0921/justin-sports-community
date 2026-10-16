import { createFileRoute } from '@tanstack/react-router';
import { SportCard } from '@/components/sports-site';
import { sports } from '@/lib/catalog';
import { useLang } from '@/lib/i18n';
export const Route = createFileRoute('/sports/')({
  head: () => ({ meta: [
    { title: 'All Sports | JustIn Sports' },
    { name: 'description', content: 'Browse all 25 sports on JustIn Sports and find your community.' },
    { property: 'og:title', content: 'All Sports | JustIn Sports' },
    { property: 'og:description', content: 'Explore every sport in the JustIn Sports community.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: SportsPage,
});
function SportsPage() {
  const { t } = useLang();
  return <section className="section site-container"><p className="section-label mb-4">{t('Explore your sports')}</p><h1 className="section-heading">{t('ALL')} <em>{t('SPORTS.')}</em></h1><div className="club-grid sports-grid">{sports.map(s => <SportCard key={s.id} sport={s} />)}</div></section>;
}
