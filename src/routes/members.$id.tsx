import { isReel } from '@/lib/reels';
import { useCatalogStates } from '@/hooks/use-catalog-states';
import { HostedEventActions } from '@/components/manage-actions';
import { usePageOverrides, EditManagedPageButton } from '@/components/managed-page-editor';
import { withPageOverride } from '@/lib/managed-pages';
import { isManagedPage } from '@/lib/managed-pages';
import { ManagePageButton } from '@/components/manage-page-button';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listArchivedPosts } from '@/lib/post-management.functions';
import { RestorePostButton } from '@/components/post-settings';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { useServerFn } from '@tanstack/react-start';
import { openChat } from '@/lib/inbox.functions';
import { getPublicProfile } from '@/lib/public-profile.functions';
import { useAccount } from '@/components/account-provider';
import { ArrowLeft, Rows3, CalendarDays, Users, Film, MessageCircle, UserPlus, Info, MoreHorizontal, Bookmark, Archive, GraduationCap, Settings2, Settings, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Avatar, PostCard, postCover, postPhotos } from '@/components/community-post';
import { MemberMusic } from '@/components/member-music';
import { QuickCheckout } from '@/components/quick-checkout';
import { LIN_YU_MUSIC_MEMBER_ID } from '@/lib/music';
import { clubs } from '@/lib/clubs';
import { arenaEvents, officialClubs, officialAcademies, officialEvents } from '@/lib/catalog';
import { eventOffer, usePhaseTwoText, type Offer } from '@/lib/phase-two';
import { useCommunityText } from '@/lib/community';
import { useSocial, useFollowCounts } from '@/lib/social';
import { useCommunity, type Post } from '@/lib/members';
import { ProfileStatList, type StatKind } from '@/components/profile-stat-list';
import { getProfileClubs, type ProfileClub } from '@/lib/follow-list.functions';
import { MemberTitle } from '@/components/member-title';
import { listHostedEvents, listMyHostedEvents } from '@/lib/hosted-events.functions';
import { listProfileSessions } from '@/lib/event-registration.functions';
import { listShopProducts } from '@/lib/shop-products.functions';
import { productOffer } from '@/lib/shop-products';
import { OfferCard } from '@/components/quick-checkout';
import { ManageProduct, ProductPhotos } from '@/components/add-product';

export const Route = createFileRoute('/members/$id')({
  loader: ({ params }) => getPublicProfile({ data: { id: params.id } }),
  head: ({ params }) => ({ meta: [
    { title: `${params.id === 'lin-yu' ? 'Lin Yu 林雨' : 'Member'} — Community profile | JustIn Sports` },
    { name: 'description', content: 'Discover member photos, clubs, community events and entertainment at JustIn Sports.' },
    { property: 'og:title', content: `${params.id === 'lin-yu' ? 'Lin Yu 林雨' : 'Member'} — Community profile | JustIn Sports` },
    { property: 'og:description', content: 'Photos, clubs and community moments from JustIn Sports.' },
    { property: 'og:type', content: 'profile' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: MemberPage,
});

function MemberPage() {
  const { id } = Route.useParams();
  return <MemberProfile key={id} id={id} />;
}
function MemberProfile({ id }: { id: string }) {
  const navigate=useNavigate();
  const t = useCommunityText(); const pt = usePhaseTwoText();
  const { findMember, posts } = useCommunity();
  const [view, setView] = useState<'feed' | 'event' | 'clubs' | 'academies' | 'entertainment' | 'products' | 'saved' | 'archive'>('feed');
  const { followed, saved, change } = useSocial();
  const counts = useFollowCounts(id);
  const [followBusy, setFollowBusy] = useState(false);
  const startChat = useServerFn(openChat);
  const [chatBusy, setChatBusy] = useState(false);
  const [error, setError] = useState('');
  const [offer, setOffer] = useState<Offer | null>(null);
  const [statList, setStatList] = useState<StatKind | null>(null);
  const publicMember = Route.useLoaderData();
  const { user, identity, actor, requireAccount } = useAccount();
  const loadClubs = useServerFn(getProfileClubs);
  const joined = useQuery({ queryKey: ['profile-clubs', id, user?.id ?? 'visitor'], queryFn: () => loadClubs({ data: { key: id } }) });
  const loadHosted = useServerFn(listHostedEvents);
  const catalogStates = useCatalogStates();
  const loadMine = useServerFn(listMyHostedEvents);
  const ownedEvents = useQuery({ queryKey: ['hosted-events', 'mine'], queryFn: () => loadMine(), enabled: !!user });
  const manageable = (ownedEvents.data ?? []).filter(e => e.hostKey === id);
  const loadProducts = useServerFn(listShopProducts);
  const listed = useQuery({ queryKey: ['shop-products'], queryFn: () => loadProducts() });
  const myProducts = (listed.data ?? []).filter(p => p.sellerKey === id);
  const hosted = useQuery({ queryKey: ['hosted-events'], queryFn: () => loadHosted() });
  const loadJoined = useServerFn(listProfileSessions);
  const registered = useQuery({ queryKey: ['profile-sessions', id, user?.id ?? 'visitor'], queryFn: () => loadJoined({ data: { profileKey: id } }), enabled: !!user });
  const example = findMember(id);
  const overrides = usePageOverrides();
  const baseMember = publicMember ? { ...publicMember, ...(example ? { clubs:example.clubs, handle:example.handle, sessions:example.sessions, followers:example.followers, following:example.following, avatar:publicMember.avatar || example.avatar } : {}) } : example;
  const member = withPageOverride(baseMember, overrides.get(id));
  // Identities are separate users: only the identity currently in use owns this page.
  const ownProfile = !!actor && id === actor;
  const adminView = identity === 'justin-sports' && isManagedPage(id);
  const loadArchive = useServerFn(listArchivedPosts);
  const archive = useQuery({ queryKey: ['archived-posts', user?.id, id], queryFn: () => loadArchive({ data: { profileKey: id } }), enabled: !!user && ownProfile && view === 'archive' });
  const archivedPosts = (archive.data ?? []) as Post[];
  const back = null;
  if (!member) return <section className="section site-container profile-page"><h1 className="section-heading">{t('MEMBER NOT FOUND.')}</h1>{back}</section>;
  const mine = posts.filter(p => p.memberId === member.id);
  // Read the open post from live data so likes and comments refresh while it is open.
  const following = followed.includes(id);
  const isBrand = id === 'justin-sports';
  const canManage = isBrand && identity === 'justin-sports';
  // Clubs are real approved memberships; JustIn Sports also lists the official clubs it runs.
  const joinedClubs = joined.data ?? [];
  const myClubs: ProfileClub[] = isBrand ? [...officialClubs.map(c => ({ ...c, role: 'owner' as const })), ...joinedClubs.filter(c => !officialClubs.some(o => o.id === c.id))].filter(c => !catalogStates.has(c.id)) : joinedClubs;
  const taggedEvents = mine.flatMap(p => p.tags?.filter(tag => tag.kind === 'event').map(tag => tag.id) ?? []);
  const myHosted = (hosted.data ?? []).filter(e => e.hostKey === id);
  const joinedIds = new Set(registered.data ?? []);
  // Sessions = events this profile hosts or is tagged in, plus every event it actually registered for (real registration data, newest first; the server applies the Sessions privacy setting).
  const base = [...myHosted, ...(isBrand ? officialEvents : arenaEvents.filter(e => taggedEvents.includes(e.id) || e.host === member.name))];
  const known = [...(hosted.data ?? []), ...arenaEvents, ...officialEvents];
  const attended = (registered.data ?? []).map(eid => known.find(e => e.id === eid)).filter((e): e is NonNullable<typeof e> => !!e);
  const events = [...base, ...attended].filter((e, i, all) => all.findIndex(x => x.id === e.id) === i).filter(e => !catalogStates.has(e.id));
  const hostIds = new Set([...myHosted.map(e => e.id), ...events.filter(e => e.host === member.name || (isBrand && officialEvents.some(o => o.id === e.id))).map(e => e.id)]);
  const entityCard = (c: ProfileClub) => <article className="program-item" key={c.id}>{c.image && <img className="program-photo" src={c.image} alt={c.name} loading="lazy" />}<h3>{c.name}</h3>{c.title && <MemberTitle title={c.title} />}<p>{t(clubs.find(s => s.id === c.sport)?.name ?? c.sport)} · {t(c.region)}</p><Button variant="outline" asChild><Link to="/merchants/$id" params={{ id: c.id }}>{pt('View details')}</Link></Button></article>;
  const entertainment = mine.filter(p => isReel(p) || p.audio || p.category === 'AI Ambassador');
  const tabs = [{ id: 'feed', label: 'Feed', Icon: Rows3 }, { id: 'event', label: 'Event', Icon: CalendarDays }, { id: 'clubs', label: 'Clubs', Icon: Users }, ...(isBrand ? [{ id: 'academies', label: 'Academies', Icon: GraduationCap }] as const : []), { id: 'products', label: 'Products', Icon: ShoppingBag }, { id: 'entertainment', label: 'Entertainment', Icon: Film }] as const;
  return <section className="section site-container profile-page">
    {back}
    {overrides.get(id)?.cover && <img src={overrides.get(id)?.cover} alt="" className="mb-6 aspect-[3/1] w-full rounded-md object-cover" />}<header className="profile-head"><Avatar member={member} size={112} /><div>
      <p className="section-label">{t(member.badge)}</p><h1 className="section-heading">{member.name}</h1>
      <p className="text-muted-foreground">{member.handle}</p><p className="profile-bio">{t(member.bio)}</p>
      <Button variant="outline" size="sm" className="mb-3" asChild><Link to="/members/$id/about" params={{ id }}><Info size={16} />{t('Details')}</Link></Button>
      {joinedClubs.length > 0 && <div className="flex flex-wrap gap-2 mt-2" aria-label={t('Communities')}>{joinedClubs.slice(0, 8).map(c => <Link key={c.id} to="/communities/$id" params={{ id: c.id }} className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs hover:border-primary">{c.name}{c.title && <MemberTitle title={c.title} />}</Link>)}</div>}
      <div className="profile-stats"><span><strong>{mine.length}</strong>{t('Posts')}</span><button type="button" className="profile-stat-button" onClick={() => setStatList('sessions')}><strong>{events.length}</strong>{t('Sessions')}</button><button type="button" className="profile-stat-button" onClick={() => setStatList('clubs')}><strong>{myClubs.length}</strong>{t('Clubs')}</button></div>
      <div className="profile-social"><button type="button" className="profile-stat-button" onClick={() => setStatList('following')}><strong>{counts.data?.following ?? 0}</strong> {t('Following')}</button><button type="button" className="profile-stat-button" onClick={() => setStatList('followers')}><strong>{counts.data?.followers ?? 0}</strong> {t('Followers')}</button></div>
      {adminView && <div className="phase-actions mt-4"><ManagePageButton /><EditManagedPageButton id={id} image={baseMember?.avatar ?? ''} current={{ name: member.name, headline: member.badge, bio: member.bio }} /></div>}
      {!ownProfile && !adminView && id !== 'me' && <div className="phase-actions mt-4"><Button variant={following ? 'outline' : 'sport'} aria-pressed={following} disabled={followBusy} onClick={async () => { if (!requireAccount()) return; setFollowBusy(true); try { await change('follow', id, !following); setError(''); } catch(e) { setError(e instanceof Error ? e.message : 'Please try again.'); } finally { setFollowBusy(false); } }}><UserPlus size={17} />{t(following ? 'Unfollow' : 'Follow')}</Button><Button variant="outline" disabled={chatBusy} onClick={async () => { if (!requireAccount() || !user) return; setChatBusy(true);setError('');try{const result=await startChat({data:{identity:identity||user.id,recipient:id}});await navigate({to:'/inbox',search:{thread:result.id,tab:'messages'}});}catch(e){setError(e instanceof Error?e.message:'Messaging unavailable.');}finally{setChatBusy(false);} }}><MessageCircle size={17} />{t('Message')}</Button></div>}
      {ownProfile && <div className="phase-actions mt-4"><Button variant="sport" onClick={()=>void navigate({to:'/my-profile'})}>{t('Edit Profile')}</Button><Button variant="outline" aria-label={t('Settings')} onClick={()=>void navigate({to:'/settings'})}><Settings size={17} />{t('Settings')}</Button>{canManage && <Button variant="outline" onClick={()=>void navigate({to:'/manage'})}><Settings2 size={17} />{t('Manage')}</Button>}</div>}
      {publicMember?.location && <p className="text-muted-foreground">{publicMember.location}</p>}
      {error && <p role="alert">{error}</p>}
    </div></header>
    <div className="profile-tabs" role="tablist" aria-label={member.name}>{tabs.map(({ id: tab, label, Icon }) => <Button key={tab} variant="ghost" role="tab" aria-selected={view === tab} className={view === tab ? 'is-active' : ''} onClick={() => setView(tab)}><Icon size={18} />{t(label)}</Button>)}

      {ownProfile && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost"><MoreHorizontal />{t('More')}</Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => setView('archive')}><Archive />{t('Archive')}</DropdownMenuItem><DropdownMenuItem onSelect={() => setView('saved')}><Bookmark />{t('Saved')}</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}
    </div>
    <div className="profile-tab-content">
      {(view === 'saved' || view === 'archive') && <div className="flex items-center gap-3 mb-4"><Button variant="ghost" size="icon" title="Back to feed" aria-label="Back to feed" onClick={() => setView('feed')}><ArrowLeft /></Button><h2 className="text-xl font-bold">{view === 'archive' ? t('Archive') : t('Saved')}</h2></div>}
      {view === 'archive' && (archive.isPending ? <p role="status">Loading…</p> : archive.error ? <p role="alert" className="text-destructive">{archive.error.message}</p> : archivedPosts.length ? <div className="plaza-matrix">{archivedPosts.map(p => <div key={p.id}><PostCard post={p} member={findMember(p.memberId) ?? member} compact manage /><RestorePostButton post={p} /></div>)}</div> : <p className="text-muted-foreground">No archived posts yet.</p>)}
      {view === 'saved' && (posts.some(p => saved.includes(p.id)) ? <div className="plaza-matrix">{posts.filter(p => saved.includes(p.id)).map(p => { const author = findMember(p.memberId); return author ? <PostCard key={p.id} post={p} member={author} compact /> : null; })}</div> : <p>{t('No saved posts yet.')}</p>)}
      {view === 'feed' && (mine.length ? <div className="profile-grid">{mine.map(p => { const photos = postPhotos(p); const cover = postCover(p); return <Button key={p.id} variant="ghost" className="profile-grid-item" onClick={() => void navigate({ to: '/posts/$id', params: { id: p.id } })} aria-label={p.text}>{cover ? <img src={cover} alt={p.text} loading="lazy" /> : <span className="profile-text-tile">{p.text}</span>}{photos.length + (p.video ? 1 : 0) > 1 && <span className="profile-grid-count">{photos.length + (p.video ? 1 : 0)}</span>}{p.video && <Film className="profile-grid-count" size={22} />}</Button>; })}</div> : <p className="text-muted-foreground">{t('No posts yet.')}</p>)}
      {view === 'event' && (events.length ? <div className="program-grid">{events.map(e => <article className="program-item" key={e.id}>{e.image && <img className="program-photo" src={e.image} alt={pt(e.title)} />}<h3>{pt(e.title)}</h3><p>{e.date} · {e.place}</p><Button variant="outline" onClick={() => setOffer(eventOffer(e))}>{pt('View details')}</Button></article>)}</div> : <p className="text-muted-foreground">{t('No events yet.')}</p>)}
      {view === 'event' && (ownProfile || adminView) && manageable.length > 0 && <div className="mt-6"><p className="section-label mb-2">Manage events</p><ul className="divide-y divide-border border-y border-border">{manageable.map(e => <li key={e.id} className="py-3"><p className="font-semibold">{e.title}</p><HostedEventActions id={e.id} published={e.published} /></li>)}</ul></div>}
      {view === 'clubs' && (myClubs.length ? <div className="program-grid">{myClubs.map(entityCard)}</div> : <p>{t('No clubs yet.')}</p>)}
      {view === 'academies' && (officialAcademies.length ? <div className="program-grid">{officialAcademies.map(entityCard)}</div> : <p>{t('No academies yet.')}</p>)}
      {view === 'products' && (myProducts.length ? <div className="program-grid">{myProducts.map(p => <div key={p.id}><OfferCard offer={productOffer(p)} onSelect={setOffer} /><ProductPhotos product={p} />{ownProfile && <ManageProduct product={p} />}</div>)}</div> : <p className="text-muted-foreground">{t('No products yet.')}</p>)}
      {view === 'entertainment' && id === LIN_YU_MUSIC_MEMBER_ID && <MemberMusic />}
      {view === 'entertainment' && (entertainment.length ? <div className="plaza-matrix">{entertainment.map(p => <PostCard key={p.id} post={p} member={member} compact manage={ownProfile || adminView} reelScope />)}</div> : <p className="text-muted-foreground">{t('No entertainment yet.')}</p>)}
    </div>

    <ProfileStatList kind={statList} profileKey={id} name={member.name} clubs={myClubs} events={events} hostIds={hostIds} joinedIds={joinedIds} owner={ownProfile || adminView} onClose={() => setStatList(null)} onEvent={e => setOffer(eventOffer(e))} />
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </section>;
}
