import { merchantAvatar, personAvatar } from '@/lib/default-avatar';
import { useHiddenCatalog } from '@/hooks/use-catalog-states';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { MapPin, Search, ArrowUpRight, Sparkles, SlidersHorizontal, CalendarDays, Lock } from 'lucide-react';
import { calendarDays, dayKey, eventOnDate } from '@/lib/discovery';
import { useServerFn } from '@tanstack/react-start';
import { useQuery } from '@tanstack/react-query';
import { canOpenEvent } from '@/lib/event-registration';
import { listEventSeatCounts } from '@/lib/event-registration.functions';
import { useState, lazy, Suspense, useEffect } from 'react';
import { useNow } from '@/hooks/use-now';
import { eventLifecycle } from '@/lib/club-schedule';
import { ClientOnly } from '@tanstack/react-router';
const ArenaMap = lazy(() => import('@/components/arena-map'));
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { CreateClub } from '@/components/create-club';
import { listMemberClubs } from '@/lib/member-clubs.functions';
import { MerchantCard, SportCard } from '@/components/sports-site';
import { merchants, sports, sportName, findMerchant } from '@/lib/catalog';
import { EventAutoCover } from '@/components/event-cover';
import { LocationPicker } from '@/components/location-picker';
import { matchesLocation, toMapPins, mapView } from '@/lib/geo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StoreWall } from '@/components/store-wall';
import { QuickCheckout } from '@/components/quick-checkout';
import { HostEvent } from '@/components/host-event';
import { ActivityRecommendations } from '@/components/activity-recommendations';
import { useAccount } from '@/components/account-provider';
import { useAppExperience } from '@/components/app-experience';
import { useLang } from '@/lib/i18n';
import { filterArena, eventOffer, useArenaEvents, usePhaseTwoText, type Offer } from '@/lib/phase-two';
import { neighbourTab, usePrimarySwipe } from '@/lib/swipe-tabs';
import { arenaTabs as tabs, defaultArenaTab, type ArenaTab } from '@/lib/app-navigation';
const memberClubsQuery = queryOptions({ queryKey: ['member-clubs'], queryFn: () => listMemberClubs() });
export const Route = createFileRoute('/arena')({
  loader: ({ context }) => context.queryClient.ensureQueryData(memberClubsQuery),
  validateSearch: (s: Record<string, unknown>): { tab?: ArenaTab } => (tabs as readonly string[]).includes(String(s['tab'])) ? { tab: s['tab'] as ArenaTab } : {},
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
  const [showAIPicks, setShowAIPicks] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [day, setDay] = useState('');
  const [days, setDays] = useState<Date[]>([]);
  useEffect(() => { setDays(calendarDays(new Date())); }, []);
  const chosenDay = days.find(d => dayKey(d) === day);
  const [offer, setOffer] = useState<Offer | null>(null);
  const loadSeatCounts = useServerFn(listEventSeatCounts);
  const seatQuery = useQuery({ queryKey: ['event-seat-counts'], queryFn: () => loadSeatCounts(), refetchInterval: 60000 });
  const seatCounts = seatQuery.data ?? {};
  const { user } = useAccount();
  const { appMode } = useAppExperience();
  const { lang } = useLang();
  const tab = Route.useSearch().tab ?? defaultArenaTab;
  const hidden = useHiddenCatalog();
  const now = useNow();
  const list = tab === 'club' || tab === 'academy' || tab === 'sport' || tab === 'venue' || tab === 'store' ? null : filterArena(events.filter(e => e.kind === tab && !hidden.has(e.id) && eventLifecycle(e.date, now, e.endsAt) === 'ongoing' && matchesLocation(e.region, region) && (!chosenDay || eventOnDate(e.date, chosenDay))), sport, '', query);
  const merchantList = tab === 'club' || tab === 'academy' || tab === 'venue' ? filterArena(merchants.filter(m => m.kind === tab && !hidden.has(m.id) && matchesLocation(m.region, region)), sport, '', query) : [];
  const communityList = tab === 'club' || tab === 'academy' ? filterArena(memberClubs.filter(m => m.kind === tab && matchesLocation(m.region, region)), sport, '', query) : [];
  useEffect(() => { if (appMode) { setShowMap(false); setFiltersOpen(false); } }, [appMode]);
  const mapAvailable = tab !== 'sport' && tab !== 'store';
  // Coming back from a product page: put the Store wall back where the member left it.
  useEffect(() => {
    if (tab !== 'store') return;
    try {
      const saved = sessionStorage.getItem('justin-community-store-return');
      if (!saved) return;
      sessionStorage.removeItem('justin-community-store-return');
      const position = JSON.parse(saved) as { scrollY?: number };
      requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: Math.max(0, position.scrollY ?? 0), behavior: 'instant' as ScrollBehavior })));
    } catch { /* the Store still opens without a saved position */ }
  }, [tab]);
  const navigate = useNavigate();
  // Swiping sideways moves between the main Arena tabs; Map / AI pick / Calendar / Filter below are only changed by tapping.
  const swipe = usePrimarySwipe((direction) => { const next = neighbourTab(tabs, tab, direction); if (next) void navigate({ to: '/arena', search: { tab: next } }); });
  return <section className="section site-container arena-page" {...swipe}>
    <div className="section-head arena-page-head"><h1 className="section-heading">{t('THE')} <em>{t('ARENA.')}</em></h1><div className="phase-actions flex-wrap"><HostEvent onSave={addDraft} /><CreateClub /></div></div>
    <nav className="profile-tabs arena-tabs">{tabs.map(x => <Link key={x} to="/arena" search={{ tab: x }} className={`${x === tab ? 'is-active' : ''}${x === 'store' ? ' arena-store-tab' : ''}`}>{x === 'store' ? (lang === 'zh' ? '商店' : 'Store') : t(x.charAt(0).toUpperCase() + x.slice(1))}</Link>)}</nav>
    {tab !== 'store' && <div className="arena-subtabs" aria-label={lang === 'zh' ? 'Arena 视图' : 'Arena views'}>
      <Button variant={showMap ? 'sport' : 'ghost'} size="sm" disabled={!mapAvailable} aria-pressed={showMap} onClick={() => setShowMap(value => !value)}><MapPin />Map</Button>
      <Button variant={showAIPicks ? 'sport' : 'ghost'} size="sm" aria-pressed={showAIPicks} onClick={() => setShowAIPicks(value => !value)}><Sparkles />AI pick</Button>
      <Button variant={calendarOpen || day ? 'sport' : 'ghost'} size="sm" disabled={!list} aria-expanded={calendarOpen} onClick={() => setCalendarOpen(value => !value)}><CalendarDays />{lang === 'zh' ? '日历' : 'Calendar'}</Button>
      <Button variant="ghost" size="sm" asChild><Link to="/search" search={{ tab: 'events' }} aria-label={lang === 'zh' ? '搜索' : 'Search'}><Search /></Link></Button>
      <Button variant={filtersOpen ? 'sport' : 'ghost'} size="sm" aria-expanded={filtersOpen} aria-label={lang === 'zh' ? '展开筛选' : 'Toggle filters'} onClick={() => setFiltersOpen(value => !value)}><SlidersHorizontal />{lang === 'zh' ? '筛选' : 'Filter'}</Button>
    </div>}
    {tab === 'store' ? <StoreWall /> : <>
    {user && (!appMode || showAIPicks) && <ActivityRecommendations zh={lang === 'zh'} tab={tab} />}
    <div className="arena-view-toggle"><Button variant={showMap ? 'sport' : 'outline'} size="sm" disabled={!mapAvailable} onClick={() => setShowMap(v => !v)}><MapPin />{showMap ? t('Hide map') : t('Show map')}</Button></div>
    {showMap && mapAvailable && <ClientOnly fallback={<div className="arena-leaflet arena-map" />}><Suspense fallback={<div className="arena-leaflet arena-map" />}><ArenaMap {...mapView(region)} pins={toMapPins([...(list ?? []).map(e => ({ id: e.id, region: e.region, title: e.title, subtitle: `${e.date} · ${e.place}`, kind: 'event' as const, ...(e.merchantId ? { merchantId: e.merchantId } : {}) })), ...(list ? [] : [...merchantList, ...communityList].map(m => ({ id: m.id, region: m.region, title: m.name, subtitle: sportName(m.sport), kind: 'place' as const, merchantId: m.id })))])} /></Suspense></ClientOnly>}
    <div className={`arena-filters${filtersOpen ? ' is-open' : ''}`}><label><Search size={16} /><Input aria-label={t('Search Arena')} placeholder={t('Search Arena')} value={query} onChange={e => setQuery(e.target.value)} /></label><label><span>{t('Sport')}</span><select value={sport} onChange={e => setSport(e.target.value)} aria-label={t('Sport')}><option value="">{t('All sports')}</option>{sports.map(s => <option key={s.id} value={s.id}>{t(s.name)}</option>)}</select></label><div className="arena-location"><span>{t('Region')}</span><LocationPicker value={region} onChange={setRegion} zh={lang === 'zh'} label={t('Region')} /></div></div>
    {list && <div className={`arena-calendar${calendarOpen || day ? ' is-open' : ''}`} role="group" aria-label={lang === 'zh' ? '按日期筛选' : 'Filter by date'}>
      <button type="button" aria-pressed={!day} onClick={() => setDay('')}><small>{lang === 'zh' ? '全部' : 'Any'}</small><strong>{lang === 'zh' ? '日期' : 'date'}</strong></button>
      {days.map((d, i) => <button type="button" key={dayKey(d)} aria-pressed={day === dayKey(d)} onClick={() => setDay(day === dayKey(d) ? '' : dayKey(d))}><small>{i === 0 ? (lang === 'zh' ? '今天' : 'Today') : d.toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB', { weekday: 'short' })}</small><strong>{d.getDate()}</strong></button>)}
    </div>}
    {tab === 'sport' ? <div className="club-grid arena-sport-grid">{sports.map(item => <SportCard key={item.id} sport={item} />)}</div>
      : list ? <div className="program-grid">{list.map(e => <article key={e.id} className="program-item offer-item">{e.image ? <img className="program-photo" src={e.image} alt={e.title} loading="lazy" /> : <EventAutoCover title={t(e.title)} sport={e.sport} label={t(sportName(e.sport))} />}<span className="section-label">{t(sportName(e.sport))} · {t(e.region)}</span>{e.membersOnly && <span className="section-label"><Lock size={12} className="inline" /> {t('Members only')}</span>}{e.privacy === 'private' && <span className="section-label"><Lock size={12} className="inline" /> {t('Private')}</span>}{e.id.startsWith('draft-') && <p className="text-primary">{t('Local preview')}</p>}<h3>{canOpenEvent(e) ? <Link to="/events/$id" params={{ id: e.id }}>{t(e.title)}</Link> : t(e.title)}</h3>{(() => { const club = e.merchantId ? (findMerchant(e.merchantId) ?? memberClubs.find(m => m.id === e.merchantId)) : undefined; const clubImg = club ? ('logo' in club ? club.logo : club.image) : undefined; return <>{e.merchantId && <Link to="/merchants/$id" params={{ id: e.merchantId }} className="text-primary block"><img src={clubImg || merchantAvatar(club?.sport)} alt="" className="inline-block h-7 w-7 rounded-full object-cover mr-2" />{club?.name || t('View club')}</Link>}{!e.merchantId && e.host && (e.hostKey ? <Link to="/members/$id" params={{ id: e.hostKey }} className="text-primary block"><img src={e.hostAvatar || personAvatar(e.hostKey || e.host || '')} alt="" className="inline-block h-7 w-7 rounded-full object-cover mr-2" />{e.host}</Link> : <p className="text-primary"><img src={e.hostAvatar || personAvatar(e.hostKey || e.host || '')} alt="" className="inline-block h-7 w-7 rounded-full object-cover mr-2" />{e.host}</p>)}<p>{e.date} · {e.place}</p>{e.merchantId && e.host && e.hostKey && e.hostKey !== e.merchantId && <p>{t('posted by')} <Link to="/members/$id" params={{ id: e.hostKey }} className="text-primary">{e.host}</Link></p>}<p>{seatCounts[e.id] ?? 0} / {e.spots} {t('registered')}</p></>; })()}<div className="offer-bottom"><strong>{e.price ? `RM ${e.price}` : t('Free')}</strong>{canOpenEvent(e) ? <Button variant="outline" asChild><Link to="/events/$id" params={{ id: e.id }}>{t('View details')}<ArrowUpRight /></Link></Button> : <Button variant="outline" onClick={() => setOffer(eventOffer(e))}>{t('View details')}<ArrowUpRight /></Button>}</div></article>)}</div>
      : <div className="club-grid">{communityList.map(m => <Link key={m.id} to="/merchants/$id" params={{ id: m.id }} className="club-tile merchant-card" aria-label={m.name}><img src={m.cover || m.logo || merchantAvatar(m.sport)} alt="" loading="lazy" /><div className="tile-content"><h3 className="break-words">{m.name}</h3><p>{t(m.region)}</p></div></Link>)}{merchantList.map(m => <MerchantCard key={m.id} m={m} />)}</div>}
    {tab !== 'sport' && (list ? list.length === 0 : merchantList.length + communityList.length === 0) && <div className="arena-empty"><h2>{t('No results')}</h2><Button variant="outline" onClick={() => { setSport(''); setRegion(''); setQuery(''); setDay(''); }}>{t('Clear filters')}</Button></div>}
    </>}
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </section>;
}
