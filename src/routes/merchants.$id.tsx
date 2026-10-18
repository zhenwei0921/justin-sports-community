import { createFileRoute, notFound } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { MessageCircle, UserPlus, Check, MapPin } from 'lucide-react';
import { findMerchant, sportName } from '@/lib/catalog';
import { merchantOffers, eventOffer, useArenaEvents, usePhaseTwoText, type Offer } from '@/lib/phase-two';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { QuickCheckout, OfferCard } from '@/components/quick-checkout';
export const Route = createFileRoute('/merchants/$id')({
  beforeLoad: ({ params }) => { if (!findMerchant(params.id)) throw notFound(); },
  head: ({ params }) => ({ meta: [
    { title: `${findMerchant(params.id)?.name ?? 'Merchant'} | JustIn Sports` },
    { name: 'description', content: `Explore events, products and membership at ${findMerchant(params.id)?.name ?? 'JustIn Sports'}.` },
    { property: 'og:title', content: `${findMerchant(params.id)?.name ?? 'Merchant'} | JustIn Sports` },
    { property: 'og:description', content: `Discover ${findMerchant(params.id)?.name ?? 'JustIn Sports'} and its community programmes.` },
    { property: 'og:type', content: 'profile' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: MerchantPage,
});
function MerchantPage() {
  const { id } = Route.useParams();
  return <MerchantProfile key={id} id={id} />;
}
function MerchantProfile({ id }: { id: string }) {
  const t = usePhaseTwoText();
  const { events: allEvents } = useArenaEvents();
  const [followed, setFollowed] = useState(false);
  const [tab, setTab] = useState('Programmes');
  const [offer, setOffer] = useState<Offer | null>(null);
  const [chat, setChat] = useState(false);
  useEffect(() => { try { setFollowed(localStorage.getItem(`justin-follow-${id}`) === 'true'); } catch { /* private browser */ } }, [id]);
  const m = findMerchant(id);
  if (!m) return null;
  const offers = merchantOffers.filter(x => x.merchantId === id);
  const events = allEvents.filter(e => e.merchantId === id && (e.kind === 'activity' || e.kind === 'tournament'));
  const tabs = [...(events.length ? ['Events'] : []), ...(offers.some(x => x.kind === 'product') ? ['Products'] : []), ...(offers.some(x => x.kind !== 'product') ? ['Programmes'] : []), 'About'];
  const active = tabs.includes(tab) ? tab : tabs[0];
  function toggleFollow() { const next = !followed; setFollowed(next); try { localStorage.setItem(`justin-follow-${id}`, String(next)); } catch { /* device only */ } }
  return <section className="section site-container merchant-page">
    <header className="profile-head merchant-head">{m.image && <img src={m.image} alt={m.name} width={112} height={112} className="merchant-avatar" />}<div><p className="section-label">{t(m.kind === 'club' ? 'Club' : 'Academy')} · {t(sportName(m.sport))}</p><h1 className="section-heading">{m.name}</h1><p className="merchant-followers"><strong>{(m.followers + Number(followed)).toLocaleString()}</strong> {t('Followers')}</p><p className="profile-bio">{t(m.bio)}</p><div className="phase-actions"><Button variant={followed ? 'outline' : 'default'} aria-pressed={followed} onClick={toggleFollow}>{followed ? <Check /> : <UserPlus />}{t(followed ? 'Following' : 'Follow')}</Button><Button variant="outline" onClick={() => setChat(true)}><MessageCircle />{t('Group chat')}</Button></div></div></header>
    <nav className="profile-tabs merchant-tabs" aria-label={t('Club')}>{tabs.map(x => <Button variant="ghost" key={x} className={active === x ? 'is-active' : ''} onClick={() => setTab(x)} aria-pressed={active === x}>{t(x)}</Button>)}</nav>
    {active === 'About' ? <div className="merchant-about"><h2 className="section-heading">{t('About')}</h2><p>{t(m.bio)}</p><h3><MapPin size={18} />{t('Our location')}</h3><p>{m.address}</p><p>{m.hours}</p>{m.image && <img className="about-photo" src={m.image} alt={m.name} />}</div> : <>
      <p className="section-label mb-6">{t('Sample prices · No real payments')}{m.id === 'kheow-bin-taekwondo-academy' && ` · ${t('Ages 5–18')}`}</p>
      <div className="program-grid merchant-offers">{active === 'Events' ? events.map(e => <OfferCard key={e.id} offer={eventOffer(e)} onSelect={setOffer} />) : offers.filter(x => active === 'Products' ? x.kind === 'product' : x.kind !== 'product').map(x => <OfferCard key={x.id} offer={x} onSelect={setOffer} />)}</div>
    </>}
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
    <Dialog open={chat} onOpenChange={setChat}><DialogContent className="phase-dialog"><DialogTitle>{t('Group chat')}</DialogTitle><DialogDescription>{t('Group chat opens in Phase 4.')}</DialogDescription><Button onClick={() => setChat(false)}>{t('Done')}</Button></DialogContent></Dialog>
  </section>;
}
