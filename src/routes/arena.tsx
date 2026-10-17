import { createFileRoute, Link } from '@tanstack/react-router';
import { MapPin } from 'lucide-react';
import { MerchantCard } from '@/components/sports-site';
import { merchants, arenaEvents, sportName } from '@/lib/catalog';
import { useLang } from '@/lib/i18n';
const tabs = ['club', 'academy', 'activity', 'tournament', 'class', 'programme'] as const;
type Tab = typeof tabs[number];
export const Route = createFileRoute('/arena')({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => (tabs as readonly string[]).includes(String(s['tab'])) ? { tab: s['tab'] as Tab } : {},
  head: () => ({ meta: [
    { title: 'Arena | JustIn Sports' },
    { name: 'description', content: 'Discover clubs, academies, activities, tournaments and classes near you.' },
    { property: 'og:title', content: 'Arena | JustIn Sports' },
    { property: 'og:description', content: 'Your local sports discovery hub.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: Arena,
});
function Arena() {
  const { t } = useLang();
  const tab = Route.useSearch().tab ?? 'club';
  const list = tab === 'club' || tab === 'academy' ? null : arenaEvents.filter(e => e.kind === tab);
  return <section className="section site-container">
    <h1 className="section-heading">{t('THE')} <em>{t('ARENA.')}</em></h1>
    <div className="arena-map"><MapPin /> {t('Map of nearby clubs and events — coming soon')}</div>
    <div className="profile-tabs arena-tabs">{tabs.map(x => <Link key={x} to="/arena" search={{ tab: x }} className={x === tab ? 'is-active' : ''}>{t(x.charAt(0).toUpperCase() + x.slice(1))}</Link>)}</div>
    {list ? <div className="program-grid">{list.map(e => <article key={e.id} className="program-item">{e.image && <img className="program-photo" src={e.image} alt={e.title} loading="lazy" />}<span className="section-label">{sportName(e.sport)} · {e.region}</span><h3>{e.title}</h3><p>{e.date} · {e.place}</p><p>{e.price ? `RM ${e.price}` : t('Free')}</p>{e.merchantId && <Link to="/merchants/$id" params={{ id: e.merchantId }}>{t('View host')}</Link>}</article>)}</div>
      : <div className="club-grid">{merchants.filter(m => m.kind === tab).map(m => <MerchantCard key={m.id} m={m} />)}</div>}
  </section>;
}
