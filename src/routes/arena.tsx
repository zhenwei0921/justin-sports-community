import { useHiddenCatalog } from '@/hooks/use-catalog-states';
import { createFileRoute, Link } from '@tanstack/react-router';
import { MapPin, Search, ArrowUpRight } from 'lucide-react';
import { useState, lazy, Suspense } from 'react';
import { ClientOnly } from '@tanstack/react-router';
const ArenaMap = lazy(() => import('@/components/arena-map'));
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { CreateClub } from '@/components/create-club';
import { listMemberClubs } from '@/lib/member-clubs.functions';
import { MerchantCard } from '@/components/sports-site';
import { merchants, sports, sportName, findMerchant } from '@/lib/catalog';
import { LocationPicker } from '@/components/location-picker';
import { matchesLocation, toMapPins, mapView } from '@/lib/geo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { QuickCheckout } from '@/components/quick-checkout';
import { HostEvent } from '@/components/host-event';
import { ActivityRecommendations } from '@/components/activity-recommendations';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { filterArena, eventOffer, useArenaEvents, usePhaseTwoText, type Offer } from '@/lib/phase-two';
const tabs = ['club', 'academy', 'activity', 'tournament', 'class', 'programme'] as const;
type Tab = typeof tabs[number];
const memberClubsQuery = queryOptions({ queryKey: ['member-clubs'], queryFn: () => listMemberClubs() });
export const Route = createFileRoute('/arena')({
  loader: ({ context }) => context.queryClient.ensureQueryData(memberClubsQuery),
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
  const { data: memberClubs } = useSuspenseQuery(memberClubsQuery);
  const t = usePhaseTwoText();
  const { events, addDraft } = useArenaEvents();
  const [sport, setSport] = useState('');
  const [region, setRegion] = useState('');
  const [query, setQuery] = useState('');
  const [showMap, setShowMap] = useState(true);
  const [offer, setOffer] = useState<Offer | null>(null);
  const { user } = useAccount();
  const { lang } = useLang();
  const tab = Route.useSearch().tab ?? 'club';
  const list = tab === 'club' || tab === 'academy' ? null : filterArena(events.filter(e => e.kind === tab && matchesLocation(e.region, region)), sport, '', query);
  const hidden = useHiddenCatalog();
  const merchantList = filterArena(merchants.filter(m => m.kind === tab && !hidden.has(m.id) && matchesLocation(m.region, region)), sport, '', query);
  const communityList = filterArena(memberClubs.filter(m => m.kind === tab && matchesLocation(m.region, region)), sport, '', query);
  return <section className="section site-container">
    <div className="section-head"><h1 className="section-heading">{t('THE')} <em>{t('ARENA.')}</em></h1><div className="phase-actions flex-wrap"><HostEvent onSave={addDraft} /><CreateClub /></div></div>
    {user && <ActivityRecommendations zh={lang === 'zh'} />}
    <div className="arena-view-toggle"><Button variant={showMap ? 'sport' : 'outline'} size="sm" onClick={() => setShowMap(v => !v)}><MapPin />{showMap ? t('Hide map') : t('Show map')}</Button></div>
    {showMap && <ClientOnly fallback={<div className="arena-leaflet arena-map" />}><Suspense fallback={<div className="arena-leaflet arena-map" />}><ArenaMap {...mapView(region)} pins={toMapPins([...(list ?? []).map(e => ({ id: e.id, region: e.region, title: e.title, subtitle: `${e.date} · ${e.place}`, kind: 'event' as const, ...(e.merchantId ? { merchantId: e.merchantId } : {}) })), ...(list ? [] : [...merchantList, ...communityList].map(m => ({ id: m.id, region: m.region, title: m.name, subtitle: sportName(m.sport), kind: 'place' as const, merchantId: m.id })))])} /></Suspense></ClientOnly>}
    <div className="arena-filters"><label><Search size={16} /><Input aria-label={t('Search Arena')} placeholder={t('Search Arena')} value={query} onChange={e => setQuery(e.target.value)} /></label><label><span>{t('Sport')}</span><select value={sport} onChange={e => setSport(e.target.value)} aria-label={t('Sport')}><option value="">{t('All sports')}</option>{sports.map(s => <option key={s.id} value={s.id}>{t(s.name)}</option>)}</select></label><div className="arena-location"><span>{t('Region')}</span><LocationPicker value={region} onChange={setRegion} zh={lang === 'zh'} label={t('Region')} /></div></div>
    <nav className="profile-tabs arena-tabs">{tabs.map(x => <Link key={x} to="/arena" search={{ tab: x }} className={x === tab ? 'is-active' : ''}>{t(x.charAt(0).toUpperCase() + x.slice(1))}</Link>)}</nav>
    {list ? <div className="program-grid">{list.map(e => <article key={e.id} className="program-item offer-item">{e.image ? <img className="program-photo" src={e.image} alt={e.title} loading="lazy" /> : <div className="program-photo offer-no-photo" aria-hidden="true">{t(sportName(e.sport))}</div>}<span className="section-label">{t(sportName(e.sport))} · {t(e.region)}</span>{e.id.startsWith('draft-') && <p className="text-primary">{t('Local preview')}</p>}<h3>{t(e.title)}</h3><p>{e.date} · {e.place}</p><p>{e.spots} {t('places')}</p>{e.merchantId ? <Link to="/merchants/$id" params={{ id: e.merchantId }} className="text-primary">{findMerchant(e.merchantId)?.name ?? t('View host')}</Link> : <p>{e.host}</p>}<div className="offer-bottom"><strong>{e.price ? `RM ${e.price}` : t('Free')}</strong><Button variant="outline" onClick={() => setOffer(eventOffer(e))}>{t('View details')}<ArrowUpRight /></Button></div></article>)}</div>
      : <div className="club-grid">{communityList.map(m => <article key={m.id} className="program-item min-w-0"><span className="section-label">{t(sportName(m.sport))} · {t(m.region)}</span><h3 className="break-words">{m.name}</h3><p>{m.bio}</p><Button variant="sportOutline" asChild><Link to="/merchants/$id" params={{ id: m.id }}>{lang === 'zh' ? '查看社团' : 'View community'}<ArrowUpRight /></Link></Button></article>)}{merchantList.map(m => <MerchantCard key={m.id} m={m} />)}</div>}
    {(list ? list.length === 0 : merchantList.length + communityList.length === 0) && <div className="arena-empty"><h2>{t('No results')}</h2><Button variant="outline" onClick={() => { setSport(''); setRegion(''); setQuery(''); }}>{t('Clear filters')}</Button></div>}
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </section>;
}
