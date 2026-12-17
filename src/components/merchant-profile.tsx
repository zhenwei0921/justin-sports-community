import { merchantAvatar } from '@/lib/default-avatar';
import { useState } from 'react';
import { useNow } from '@/hooks/use-now';
import { LifecycleToggle } from '@/components/lifecycle-toggle';
import { eventLifecycle, type Lifecycle } from '@/lib/club-schedule';
import { useLang } from '@/lib/i18n';
import { Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQuery } from '@tanstack/react-query';
import { Check, UserPlus, MessageCircle, FileText, Plus, CalendarPlus, ShoppingBag } from 'lucide-react';
import { Button } from './ui/button';
import { useAccount } from './account-provider';
import { EditManagedPageButton, usePageOverrides } from './managed-page-editor';
import { EditClubButton } from './club-profile-form';
import { CommunityComposer } from './community-composer';
import { HostEvent } from './host-event';
import { AddProduct } from './add-product';
import { PostGrid } from './community-post';
import { QuickCheckout, OfferCard } from './quick-checkout';
import { openChat } from '@/lib/inbox.functions';
import { useSocial, useFollowCounts } from '@/lib/social';
import { useCommunity } from '@/lib/members';
import { findMerchant, sportName, type Merchant } from '@/lib/catalog';
import { withPageOverride, isManagedPage } from '@/lib/managed-pages';
import { merchantTabs, ownsClubProfile } from '@/lib/merchant-profile';
import type { MemberClub } from '@/lib/member-clubs';
import { choosePublishAuthor } from '@/lib/publish-as';
import { canOpenEvent } from '@/lib/event-registration';
import { merchantOffers, useArenaEvents, eventOffer, usePhaseTwoText, type Offer } from '@/lib/phase-two';
import { listShopProducts } from '@/lib/shop-products.functions';
import { productOffer } from '@/lib/shop-products';
import { useCatalogStates } from '@/hooks/use-catalog-states';
import { listClubEvents } from '@/lib/hosted-events.functions';

export function MerchantProfileView({ merchant: original, club }: { merchant: Merchant & { cover?: string }; club?: MemberClub }) {
  const t = usePhaseTwoText(); const { user, actor, identity, requireAccount } = useAccount(); const navigate = useNavigate(); const chat = useServerFn(openChat);
  const social = useSocial(); const counts = useFollowCounts(original.id); const overrides = usePageOverrides(); const m = withPageOverride(original, overrides.get(original.id));
  const own = club ? ownsClubProfile(club, user?.id, actor) : !!user && identity === 'justin-sports' && isManagedPage(m.id);
  const { posts, findMember } = useCommunity(); const { events: allEvents, addDraft } = useArenaEvents(); const states = useCatalogStates();
  const products = useQuery({ queryKey: ['shop-products'], queryFn: () => listShopProducts() });
  const [tab, setTab] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab') === 'Products' ? 'Products' : 'Feed'); const [offer, setOffer] = useState<Offer | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [creating, setCreating] = useState('');
  const clubEventsFn = useServerFn(listClubEvents); const memberEvents = useQuery({ queryKey: ['hosted-events', 'club', original.id, actor], queryFn: () => clubEventsFn({ data: { clubId: original.id, identity: actor } }), enabled: !!user && !!actor, retry: false });
  const feed = posts.filter(p => p.memberId === m.id && !p.archived); const clubEvents = (memberEvents.data?.events ?? []).filter(e => e.membersOnly); const events = [...clubEvents, ...allEvents.filter(e => !states.has(e.id) && e.merchantId === m.id && (e.kind === 'activity' || e.kind === 'tournament') && !clubEvents.some(c => c.id === e.id))];
  const offers = [...merchantOffers.filter(o => o.merchantId === m.id), ...(products.data ?? []).filter(p => p.sellerKey === m.id).map(p => ({ ...productOffer(p), merchantId: m.id }))];
  const now = useNow(); const [when, setWhen] = useState<Lifecycle>('ongoing'); const zhUi = useLang().lang === 'zh';
  const shownEvents = events.filter(e => eventLifecycle(e.date, now, e.endsAt) === when);
  const tabs = merchantTabs({ feed: feed.length, events: events.length, products: offers.filter(o => o.kind === 'product').length, programmes: offers.filter(o => o.kind !== 'product').length }); const active = tabs.includes(tab) ? tab : tabs[0];
  const author = findMember(m.id) ?? { id: m.id, name: m.name, handle: '@' + m.id, badge: m.kind, bio: m.bio, clubs: [], avatar: m.image ?? '', sessions: 0, followers: 0, following: 0 };
  async function follow() { if (!requireAccount() || busy) return; setBusy(true); setError(''); try { await social.change('follow', m.id, !social.followed.includes(m.id)); } catch(e) { setError(e instanceof Error ? e.message : 'Could not follow.'); } finally { setBusy(false); } }
  async function message() { if (!requireAccount() || busy) return; setBusy(true); setError(''); try { const thread = await chat({ data: { identity: actor, recipient: m.id } }); await navigate({ to: '/inbox', search: { tab: 'messages', thread: thread.id } }); } catch(e) { setError(e instanceof Error ? e.message : 'Could not open conversation.'); } finally { setBusy(false); } }
  function create(kind: string) { choosePublishAuthor(m.id, actor); setCreating(kind); }
  const hidden = states.get(m.id); if (hidden && !own) return <section className="section site-container"><h1 className="section-heading">PAGE UNAVAILABLE</h1><Button asChild variant="outline"><Link to="/arena">Back to Arena</Link></Button></section>;
  return <section className="section site-container merchant-page">
    {(overrides.get(m.id)?.cover || original.cover) && <img src={overrides.get(m.id)?.cover || original.cover} alt={m.name} className="aspect-[3/1] w-full object-cover rounded-md mb-6" />}
    <header className="profile-head merchant-head"><img src={m.image || merchantAvatar(m.sport)} alt={m.name} className="merchant-avatar" width={112} height={112} /><div className="min-w-0"><p className="section-label">{t(m.kind === 'academy' ? 'Academy' : m.kind === 'venue' ? 'Venue' : 'Club')} · {t(sportName(m.sport))}</p><h1 className="section-heading break-words">{m.name}</h1><p className="merchant-followers"><strong>{(counts.data?.followers ?? 0).toLocaleString()}</strong> {t('Followers')}</p><p className="profile-bio whitespace-pre-wrap">{m.bio}</p>
      <div className="phase-actions flex-wrap">{own ? (club ? <EditClubButton club={club} /> : <EditManagedPageButton id={m.id} showHeadline={false} image={findMerchant(m.id)?.image ?? ''} current={{ name: m.name, headline: '', bio: m.bio }} />) : <><Button variant={social.followed.includes(m.id) ? 'outline' : 'sport'} disabled={busy} onClick={() => void follow()}>{social.followed.includes(m.id) ? <Check /> : <UserPlus />}{t(social.followed.includes(m.id) ? 'Following' : 'Follow')}</Button><Button variant="outline" disabled={busy} onClick={() => void message()}><MessageCircle />{t('Message')}</Button></>}
      <Button asChild variant="outline"><Link to="/merchants/$id/details" params={{ id: m.id }}><FileText />Details</Link></Button>{m.kind !== 'venue' && <Button asChild variant="outline"><Link to="/communities/$id" params={{ id: m.id }}><MessageCircle />{t('Club Community')}</Link></Button>}</div>
    </div></header>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {own && <div className="phase-actions flex-wrap mb-6" aria-label="Publish for this club"><Button variant="sport" onClick={() => create('post')}><Plus />{t('Create post')}</Button><Button variant="outline" onClick={() => create('event')}><CalendarPlus />{t('Host an event')}</Button><Button variant="outline" onClick={() => create('product')}><ShoppingBag />List a product</Button></div>}
    {tabs.length > 0 && <nav className="profile-tabs merchant-tabs">{tabs.map(x => <Button variant="ghost" key={x} className={active === x ? 'is-active' : ''} aria-pressed={active === x} onClick={() => setTab(x)}>{t(x)}</Button>)}</nav>}
    {active === 'Events' && <LifecycleToggle value={when} onChange={setWhen} zh={zhUi} />}
    {active === 'Feed' ? <PostGrid posts={feed} /> : active ? <div className="program-grid merchant-offers">{active === 'Events' ? shownEvents.map(e => <OfferCard key={e.id} offer={eventOffer(e)} onSelect={o => { if (canOpenEvent(e)) void navigate({ to: '/events/$id', params: { id: e.id } }); else setOffer(o); }} />) : offers.filter(o => active === 'Products' ? o.kind === 'product' : o.kind !== 'product').map(o => <OfferCard key={o.id} offer={o} onSelect={setOffer} />)}</div> : <p className="text-muted-foreground">{t('No posts yet.')}</p>}
    <CommunityComposer hideTrigger open={creating === 'post'} onOpenChange={v => { if (!v) setCreating(''); }} /><HostEvent hideTrigger onSave={addDraft} open={creating === 'event'} onOpenChange={v => { if (!v) setCreating(''); }} /><AddProduct hideTrigger open={creating === 'product'} onOpenChange={v => { if (!v) setCreating(''); }} /><QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </section>;
}
