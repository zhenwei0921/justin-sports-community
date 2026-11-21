import { useCatalogStates } from '@/hooks/use-catalog-states';
import { usePageOverrides, EditManagedPageButton } from '@/components/managed-page-editor';
import { withPageOverride } from '@/lib/managed-pages';
import { createFileRoute, Link, notFound, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { openChat } from '@/lib/inbox.functions';
import { useState } from 'react';
import { MessageCircle, UserPlus, Check, MapPin } from 'lucide-react';
import { ManagePageButton } from '@/components/manage-page-button';
import { isManagedPage } from '@/lib/managed-pages';
import { findMerchant, sportName } from '@/lib/catalog';
import { merchantOffers, eventOffer, useArenaEvents, usePhaseTwoText, type Offer } from '@/lib/phase-two';
import { Button } from '@/components/ui/button';
import { useSocial, useFollowCounts } from '@/lib/social';
import { useAccount } from '@/components/account-provider';
import { QuickCheckout, OfferCard } from '@/components/quick-checkout';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { getMemberClub } from '@/lib/member-clubs.functions';
import { isMemberClubId } from '@/lib/member-clubs';
import { useLang } from '@/lib/i18n';
import { useCommunity, type Member } from '@/lib/members';
import { PostCard } from '@/components/community-post';
const clubQuery = (id: string) => queryOptions({ queryKey: ['member-club', id], queryFn: () => getMemberClub({ data: { id } }) });
export const Route = createFileRoute('/merchants/$id')({
  loader: async ({ params, context }) => {
    if (findMerchant(params.id)) return { name: findMerchant(params.id)?.name };
    if (!isMemberClubId(params.id)) throw notFound();
    const club = await context.queryClient.ensureQueryData(clubQuery(params.id));
    if (!club) throw notFound();
    return { name: club.name };
  },
  head: ({ loaderData }) => ({ meta: [
    { title: `${loaderData?.name ?? 'Community'} | JustIn Sports` },
    { name: 'description', content: `Explore events and community at ${loaderData?.name ?? 'JustIn Sports'}.` },
    { property: 'og:title', content: `${loaderData?.name ?? 'Community'} | JustIn Sports` },
    { property: 'og:description', content: `Discover ${loaderData?.name ?? 'JustIn Sports'} and its community programmes.` },
    { property: 'og:type', content: 'profile' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: MerchantPage,
});
function MerchantPage() {
  const { id } = Route.useParams();
  return isMemberClubId(id) ? <MemberClubPage key={id} id={id} /> : <MerchantProfile key={id} id={id} />;
}
function MemberClubPage({ id }: { id: string }) {
  const { data: club } = useSuspenseQuery(clubQuery(id));
  const { identity } = useAccount();
  const hiddenState = useCatalogStates().get(id);
  const { lang } = useLang();
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  if (!club) return null;
  if (hiddenState && identity !== 'justin-sports') return <PageUnavailable />;
  return <section className="section site-container merchant-page">
    <header className="profile-head merchant-head"><div className="min-w-0"><p className="section-label">{t(club.kind === 'academy' ? 'Academy' : 'Club', club.kind === 'academy' ? '学院' : '社团')} · {sportName(club.sport)} · {club.region}</p><h1 className="section-heading break-words">{club.name}</h1><p className="profile-bio whitespace-pre-wrap break-words">{club.bio}</p></div></header>
    {(club.address || club.hours) && <div className="merchant-about mb-8"><h2 className="flex items-center gap-2 font-display text-2xl"><MapPin size={18} />{t('Our location', '地点')}</h2><p>{club.address}</p><p>{club.hours}</p></div>}
    <h2 className="font-display text-3xl mb-4">{t('Club Community', '俱乐部社群')}</h2>
    <Button asChild variant="sport"><Link to="/communities/$id" params={{ id }}><MessageCircle />{t('Club Community', '俱乐部社群')}</Link></Button>
  </section>;
}
function MerchantProfile({ id }: { id: string }) {
  const t = usePhaseTwoText();
  const { events: allEvents } = useArenaEvents();
  const social = useSocial();
  const counts = useFollowCounts(id);
  const { requireAccount, identity, user } = useAccount();
  const navigate = useNavigate();
  const startChat = useServerFn(openChat);
  const [chatBusy, setChatBusy] = useState(false);
  const adminView = identity === 'justin-sports' && isManagedPage(id);
  const followed = social.followed.includes(id);
  const [followBusy, setFollowBusy] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Feed');
  const { posts, findMember } = useCommunity();
  const [offer, setOffer] = useState<Offer | null>(null);
  const overrides = usePageOverrides();
  const m = withPageOverride(findMerchant(id), overrides.get(id));
  const catalogStates = useCatalogStates();
  const hiddenState = catalogStates.get(id);
  if (!m) return null;
  if (hiddenState && !adminView) return <PageUnavailable />;
  const offers = merchantOffers.filter(x => x.merchantId === id);
  const events = allEvents.filter(e => !catalogStates.has(e.id) && e.merchantId === id && (e.kind === 'activity' || e.kind === 'tournament'));
  // Merchant pages post like members: posts published as this page form its Feed.
  const author: Member = findMember(id) ?? { id, name: m.name, handle: '@' + id, badge: m.kind === 'club' ? 'Club' : 'Academy', bio: m.bio, clubs: [], avatar: m.image ?? '', sessions: 0, followers: 0, following: 0 };
  const feed = posts.filter(p => p.memberId === id && !p.archived);
  const tabs = ['Feed', ...(events.length ? ['Events'] : []), ...(offers.some(x => x.kind === 'product') ? ['Products'] : []), ...(offers.some(x => x.kind !== 'product') ? ['Programmes'] : []), 'About'];
  const active = tabs.includes(tab) ? tab : tabs[0];
  // Messages to managed pages arrive in the JustIn Sports Inbox labelled with this page.
  async function messagePage() { if (!requireAccount() || !user || chatBusy) return; setChatBusy(true); setError(''); try { const r = await startChat({ data: { identity: identity || user.id, recipient: id } }); await navigate({ to: '/inbox', search: { thread: r.id, tab: 'messages' } }); } catch (e) { setError(e instanceof Error ? e.message : 'Messaging unavailable.'); } finally { setChatBusy(false); } }
  async function toggleFollow() { if (!requireAccount() || followBusy) return; setFollowBusy(true); try { await social.change('follow', id, !followed); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); } finally { setFollowBusy(false); } }
  return <section className="section site-container merchant-page">
    {hiddenState && <p role="status" className="section-label text-destructive mb-4">{hiddenState === 'removed' ? 'Removed · only JustIn Sports can see this page' : 'Unpublished · only JustIn Sports can see this page'}</p>}
    {overrides.get(id)?.cover && <img src={overrides.get(id)?.cover} alt="" className="mb-6 aspect-[3/1] w-full rounded-md object-cover" />}<header className="profile-head merchant-head">{m.image && <img src={m.image} alt={m.name} width={112} height={112} className="merchant-avatar" />}<div><p className="section-label">{t(m.kind === 'club' ? 'Club' : 'Academy')} · {t(sportName(m.sport))}</p><h1 className="section-heading">{m.name}</h1><p className="merchant-followers"><strong>{(m.followers + (counts.data?.followers ?? 0)).toLocaleString()}</strong> {t('Followers')}</p><p className="profile-bio">{t(m.bio)}</p><div className="phase-actions">{adminView ? <><ManagePageButton variant="default" /><EditManagedPageButton id={id} showHeadline={false} image={findMerchant(id)?.image ?? ''} current={{ name: m.name, headline: '', bio: m.bio }} /></> : <Button variant={followed ? 'outline' : 'default'} aria-pressed={followed} disabled={followBusy} onClick={toggleFollow}>{followed ? <Check /> : <UserPlus />}{t(followed ? 'Following' : 'Follow')}</Button>}{!adminView && <Button variant="outline" disabled={chatBusy} onClick={messagePage}><MessageCircle />{t('Message')}</Button>}<Button asChild variant="outline"><Link to="/communities/$id" params={{ id }}><MessageCircle />{t('Club Community')}</Link></Button></div></div></header>
    {error && <p role="alert">{error}</p>}
    <nav className="profile-tabs merchant-tabs" aria-label={t('Club')}>{tabs.map(x => <Button variant="ghost" key={x} className={active === x ? 'is-active' : ''} onClick={() => setTab(x)} aria-pressed={active === x}>{t(x)}</Button>)}</nav>
    {active === 'Feed' ? (feed.length ? <div className="plaza-feed grid gap-6 max-w-2xl">{feed.map(p => <PostCard key={p.id} post={p} member={{ ...author, name: m.name, avatar: author.avatar || m.image || '' }} manage={adminView} />)}</div> : <div className="text-muted-foreground"><p>{t('No posts yet.')}</p>{adminView && <Button asChild variant="sport" className="mt-4"><Link to="/community">{t('Create post')}</Link></Button>}</div>) : active === 'About' ? <div className="merchant-about"><h2 className="section-heading">{t('About')}</h2><p>{t(m.bio)}</p><h3><MapPin size={18} />{t('Our location')}</h3><p>{m.address}</p><p>{m.hours}</p>{m.image && <img className="about-photo" src={m.image} alt={m.name} />}</div> : <>
      <p className="section-label mb-6">{t('Sample prices · No real payments')}{m.id === 'kheow-bin-taekwondo-academy' && ` · ${t('Ages 5–18')}`}</p>
      <div className="program-grid merchant-offers">{active === 'Events' ? events.map(e => <OfferCard key={e.id} offer={eventOffer(e)} onSelect={setOffer} />) : offers.filter(x => active === 'Products' ? x.kind === 'product' : x.kind !== 'product').map(x => <OfferCard key={x.id} offer={x} onSelect={setOffer} />)}</div>
    </>}
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </section>;
}

/** Shown to visitors when JustIn Sports has unpublished or removed a club or academy. */
function PageUnavailable() {
  const { lang } = useLang();
  return <section className="section site-container">
    <h1 className="section-heading">{lang === 'zh' ? '此主页暂不可用' : 'PAGE UNAVAILABLE'}</h1>
    <p className="text-muted-foreground mb-4">{lang === 'zh' ? '这个俱乐部或学院目前没有公开。' : 'This club or academy is not public right now.'}</p>
    <Button variant="sportOutline" asChild><Link to="/arena">{lang === 'zh' ? '返回运动广场' : 'Back to Arena'}</Link></Button>
  </section>;
}
