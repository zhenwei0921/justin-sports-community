import { createFileRoute, Link } from '@tanstack/react-router';
import { findMerchant, arenaEvents, sportName } from '@/lib/catalog';
import { useLang } from '@/lib/i18n';
export const Route = createFileRoute('/merchants/$id')({
  head: () => ({ meta: [
    { title: 'Club & Academy | JustIn Sports' },
    { name: 'description', content: 'Club or academy page on JustIn Sports with events and programmes.' },
    { property: 'og:title', content: 'Club & Academy | JustIn Sports' },
    { property: 'og:description', content: 'Events, programmes and details.' },
    { property: 'og:type', content: 'profile' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: MerchantPage,
});
function MerchantPage() {
  const { id } = Route.useParams();
  const { t } = useLang();
  const m = findMerchant(id);
  if (!m) return <section className="section site-container"><h1 className="section-heading">{t('NOT FOUND.')}</h1><Link to="/arena">{t('Arena')}</Link></section>;
  const events = arenaEvents.filter(e => e.merchantId === m.id);
  return <section className="section site-container profile-page">
    <header className="profile-head">{m.image && <img src={m.image} alt={m.name} width={112} height={112} className="merchant-avatar" />}<div><p className="section-label">{t(m.kind === 'club' ? 'Club' : 'Academy')} · {sportName(m.sport)}</p><h1 className="section-heading">{m.name}</h1><p className="text-muted-foreground">{m.followers} {t('Followers')}</p><p className="profile-bio">{t(m.bio)}</p><p className="text-muted-foreground">{m.address} · {m.hours}</p></div></header>
    {events.length > 0 && <div className="program-grid">{events.map(e => <article key={e.id} className="program-item"><span className="section-label">{t(e.kind)}</span><h3>{e.title}</h3><p>{e.date} · {e.price ? `RM ${e.price}` : t('Free')}</p></article>)}</div>}
  </section>;
}
