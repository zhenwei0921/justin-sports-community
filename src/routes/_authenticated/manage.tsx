import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, ArrowUpRight, CalendarDays, GraduationCap, LayoutList, MapPin, MessageCircle, Rows3, ShieldCheck, Users } from 'lucide-react';
import { managedPages, isManagedPage, isJustinCreatedClub, type ManagedPage } from '@/lib/managed-pages';
import { listMemberClubs } from '@/lib/member-clubs.functions';
import { listMyHostedEvents } from '@/lib/hosted-events.functions';
import { CatalogActions, HostedEventActions } from '@/components/manage-actions';
import { useCatalogStates } from '@/hooks/use-catalog-states';
import { EventAutoCover } from '@/components/event-cover';
import { useAccount } from '@/components/account-provider';
import { Button } from '@/components/ui/button';
import { PostCard } from '@/components/community-post';
import { RestorePostButton } from '@/components/post-settings';
import { QuickCheckout } from '@/components/quick-checkout';
import { canManageSite } from '@/lib/account';
import { officialAcademies, officialClubs, officialVenues, officialEvents, sportName, findMerchant, isOfficialMerchant, type Merchant } from '@/lib/catalog';
import { eventOffer, type Offer } from '@/lib/phase-two';
import { useCommunity, type Member, type Post } from '@/lib/members';
import { listArchivedPosts } from '@/lib/post-management.functions';
import { useLang } from '@/lib/i18n';
import { ClubLevelBadge } from '@/components/club-share-card';

export const Route = createFileRoute('/_authenticated/manage')({
  head: () => ({ meta: [
    { title: 'Manage Console | JustIn Sports' },
    { name: 'description', content: 'Private JustIn Sports console for official clubs, academies, Arena events and content.' },
    { property: 'og:title', content: 'Manage Console | JustIn Sports' },
    { property: 'og:description', content: 'Manage official JustIn Sports clubs, academies, events and posts.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
    { name: 'robots', content: 'noindex' },
  ] }),
  component: ManageConsole,
});

type Section = 'pages' | 'entities' | 'events' | 'content';

function ManageConsole() {
  const { account, identity, switchIdentity, loading } = useAccount();
  const { lang } = useLang();
  const txt = (en: string, zh: string) => lang === 'zh' ? zh : en;
  const owns = !!account?.identities.some(i => i.id === 'justin-sports');
  const allowed = canManageSite(identity, owns);
  const [section, setSection] = useState<Section>('pages');
  const [offer, setOffer] = useState<Offer | null>(null);
  const { posts, findMember } = useCommunity();
  const loadArchive = useServerFn(listArchivedPosts);
  const loadClubs = useServerFn(listMemberClubs);
  const createdClubs = useQuery({ queryKey: ['member-clubs', 'manage'], queryFn: () => loadClubs(), enabled: allowed });
  const archive = useQuery({ queryKey: ['archived-posts', 'manage', 'justin-sports'], queryFn: () => loadArchive({ data: { profileKey: 'justin-sports' } }), enabled: allowed && section === 'content' });
  const states = useCatalogStates();
  const loadMyEvents = useServerFn(listMyHostedEvents);
  const myEvents = useQuery({ queryKey: ['hosted-events', 'manage'], queryFn: () => loadMyEvents(), enabled: allowed && section === 'events' });

  if (loading) return <section className="section site-container"><p role="status">{txt('Loading…', '加载中…')}</p></section>;
  if (!owns) return <section className="section site-container"><h1 className="section-heading">{txt('MANAGE CONSOLE', '管理后台')}</h1><p className="text-muted-foreground mb-4">{txt('Only JustIn Sports administrators can open this console.', '只有 JustIn Sports 管理员可以进入此后台。')}</p><Button variant="sportOutline" asChild><Link to="/community"><ArrowLeft />{txt('Back to community', '返回社群')}</Link></Button></section>;
  if (!allowed) return <section className="section site-container"><h1 className="section-heading">{txt('MANAGE CONSOLE', '管理后台')}</h1><p className="text-muted-foreground mb-4">{txt('Switch to the JustIn Sports identity to manage official content.', '请切换至 JustIn Sports 身份以管理官方内容。')}</p><Button variant="sport" onClick={() => void switchIdentity('justin-sports')}><ShieldCheck />{txt('Use JustIn Sports', '切换至 JustIn Sports')}</Button></section>;

  const author = (id: string): Member | undefined => {
    const member = findMember(id); if (member) return member;
    const m = findMerchant(id);
    return m ? { id, name: m.name, handle: `@${id}`, badge: m.kind === 'academy' ? 'Academy' : m.kind === 'venue' ? 'Venue' : 'club', bio: m.bio, clubs: [], avatar: m.image ?? '', sessions: 0, followers: m.followers, following: 0 } : undefined;
  };
  const ownsPost = (p: Post) => p.memberId === 'justin-sports' || isOfficialMerchant(p.memberId) || isManagedPage(p.memberId);
  const brandPosts = posts.filter(ownsPost);
  const archived = (archive.data ?? []) as Post[];
  const pages: ManagedPage[] = [...managedPages(), ...(createdClubs.data ?? []).filter(isJustinCreatedClub).map(c => ({ id: c.id, name: c.name, kind: c.kind, detail: c.region }))].filter(p => states.get(p.id) !== 'removed');
  const sections = [
    { id: 'pages', label: txt('Managed Pages', '旗下主页'), Icon: LayoutList, count: pages.length },
    { id: 'entities', label: txt('Clubs, Academies & Venues', '俱乐部、学院与场馆'), Icon: Users, count: officialClubs.length + officialAcademies.length + officialVenues.length },
    { id: 'events', label: txt('Arena Events', '运动广场活动'), Icon: CalendarDays, count: officialEvents.length },
    { id: 'content', label: txt('Content', '内容'), Icon: Rows3, count: brandPosts.length },
  ] as const;
  const entityRow = (m: Merchant) => <article key={m.id} className="program-item">
    {m.image && <img className="program-photo" src={m.image} alt={m.name} loading="lazy" />}
    <p className="section-label">{sportName(m.sport)} · {m.region}</p>
    <h3>{m.name} <ClubLevelBadge clubId={m.id} compact /></h3>
    <p className="text-muted-foreground">{m.followers.toLocaleString()} {txt('followers', '粉丝')} · {m.hours}</p>
    <div className="phase-actions mt-3">
      <Button variant="outline" size="sm" asChild><Link to="/merchants/$id" params={{ id: m.id }}><ArrowUpRight size={16} />{txt('Page', '主页')}</Link></Button>
      {m.kind !== 'venue' && <Button variant="sport" size="sm" asChild><Link to="/communities/$id" params={{ id: m.id }}><MessageCircle size={16} />{txt('Community & approvals', '社群与审核')}</Link></Button>}
    </div>
    <CatalogActions id={m.id} kind="club" state={states.get(m.id)} />
  </article>;

  return <section className="section site-container profile-page">
    <Button variant="sportOutline" asChild><Link to="/members/$id" params={{ id: 'justin-sports' }}><ArrowLeft />{txt('Back to profile', '返回主页')}</Link></Button>
    <header className="mt-6 mb-6">
      <p className="section-label flex items-center gap-2"><ShieldCheck size={16} />{txt('Private · JustIn Sports only', '私密 · 仅限 JustIn Sports')}</p>
      <h1 className="section-heading">{txt('MANAGE CONSOLE', '管理后台')}</h1>
    </header>
    <div className="profile-tabs" role="tablist" aria-label={txt('Manage Console', '管理后台')}>
      {sections.map(({ id, label, Icon, count }) => <Button key={id} variant="ghost" role="tab" aria-selected={section === id} className={section === id ? 'is-active' : ''} onClick={() => setSection(id)}><Icon size={18} />{label} <span className="text-muted-foreground">({count})</span></Button>)}
    </div>
    <div className="profile-tab-content">
      {section === 'pages' && <ul className="divide-y divide-border border-y border-border">{pages.map(p => <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
        {p.image ? <img src={p.image} alt="" width={48} height={48} loading="lazy" className="size-12 rounded-full object-cover" /> : <span className="size-12 rounded-full bg-muted" />}
        <div className="min-w-0 flex-1"><p className="font-semibold">{p.name}</p><p className="text-sm text-muted-foreground">{p.kind === 'member' ? txt('Member', '会员') : p.kind === 'club' ? txt('Club', '俱乐部') : p.kind === 'venue' ? txt('Venue', '场馆') : txt('Academy', '学院')} · {p.detail}</p></div>
        <Button variant="outline" size="sm" asChild>{p.kind === 'member' ? <Link to="/members/$id" params={{ id: p.id }}><ArrowUpRight size={16} />{txt('Open page', '打开主页')}</Link> : <Link to="/merchants/$id" params={{ id: p.id }}><ArrowUpRight size={16} />{txt('Open page', '打开主页')}</Link>}</Button>
        {p.kind !== 'member' && p.kind !== 'venue' && <Button variant="sport" size="sm" asChild><Link to="/communities/$id" params={{ id: p.id }}><MessageCircle size={16} />{txt('Community', '社群')}</Link></Button>}
        {p.kind !== 'member' && <div className="w-full"><CatalogActions id={p.id} kind="club" state={states.get(p.id)} /></div>}
      </li>)}</ul>}
      {section === 'entities' && <>
        <h2 className="font-display text-3xl mb-4 flex items-center gap-2"><Users />{txt('Clubs', '俱乐部')}</h2>
        <div className="program-grid mb-10">{officialClubs.filter(m => states.get(m.id) !== 'removed').map(entityRow)}</div>
        <h2 className="font-display text-3xl mb-4 flex items-center gap-2"><GraduationCap />{txt('Academies', '学院')}</h2>
        <div className="program-grid mb-10">{officialAcademies.filter(m => states.get(m.id) !== 'removed').map(entityRow)}</div>
        <h2 className="font-display text-3xl mb-4 flex items-center gap-2"><MapPin />{txt('Venues', '场馆')}</h2>
        <div className="program-grid">{officialVenues.filter(m => states.get(m.id) !== 'removed').map(entityRow)}</div>
      </>}
      {section === 'events' && <><h2 className="font-display text-3xl mb-4">{txt('Hosted events', '发布的活动')}</h2>{myEvents.isPending ? <p role="status">{txt('Loading…', '加载中…')}</p> : myEvents.error ? <p role="alert" className="text-destructive">{myEvents.error.message}</p> : (myEvents.data ?? []).filter(e => e.hostKey === 'justin-sports' || isManagedPage(e.hostKey)).length ? <ul className="divide-y divide-border border-y border-border mb-10">{(myEvents.data ?? []).filter(e => e.hostKey === 'justin-sports' || isManagedPage(e.hostKey)).map(e => <li key={e.id} className="py-3"><p className="font-semibold">{e.title}</p><p className="text-sm text-muted-foreground">{managedPages().find(p => p.id === e.hostKey)?.name ?? 'JustIn Sports'} · {e.date}</p><HostedEventActions id={e.id} published={e.published} /></li>)}</ul> : <p className="text-muted-foreground mb-10">{txt('No hosted events yet.', '暂无发布的活动。')}</p>}<h2 className="font-display text-3xl mb-4">{txt('Official events', '官方活动')}</h2><div className="program-grid">{officialEvents.filter(e => states.get(e.id) !== 'removed').map(e => <article key={e.id} className="program-item">
        {e.image ? <img className="program-photo" src={e.image} alt={e.title} loading="lazy" /> : <EventAutoCover title={e.title} sport={e.sport} />}
        <p className="section-label">{e.kind} · {sportName(e.sport)}</p>
        <h3>{e.title}</h3>
        <p>{e.date} · {e.place}</p>
        <p className="text-muted-foreground">{findMerchant(e.merchantId ?? '')?.name} · {e.price ? `RM ${e.price}` : txt('Free', '免费')} · {e.spots} {txt('places', '个名额')}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => setOffer(eventOffer(e))}>{txt('View details', '查看详情')}</Button>
        <CatalogActions id={e.id} kind="event" state={states.get(e.id)} />
      </article>)}</div></>}
      {section === 'content' && <>
        <h2 className="font-display text-3xl mb-2">{txt('Published posts', '已发布帖子')}</h2>
        <p className="text-muted-foreground mb-4">{txt('Use ⋯ on a post to edit it, unpublish it (Archive) or remove it (Delete). Unpublished posts are listed below with Restore.', '点击帖子的 ⋯ 可编辑、下架（归档）或移除（删除）。已下架的帖子在下方，可点 Restore 重新发布。')}</p>
        {brandPosts.length ? <div className="plaza-matrix mb-10">{brandPosts.map(p => { const m = author(p.memberId); return m ? <PostCard key={p.id} post={p} member={m} compact manage /> : null; })}</div> : <p className="text-muted-foreground mb-10">{txt('No posts yet.', '暂无帖子。')}</p>}
        <h2 className="font-display text-3xl mb-4">{txt('Archived', '已归档')}</h2>
        {archive.isPending ? <p role="status">{txt('Loading…', '加载中…')}</p> : archive.error ? <p role="alert" className="text-destructive">{archive.error.message}</p> : archived.length ? <div className="plaza-matrix">{archived.map(p => { const m = author(p.memberId); return m ? <div key={p.id}><PostCard post={p} member={m} compact manage /><RestorePostButton post={p} /></div> : null; })}</div> : <p className="text-muted-foreground">{txt('No archived posts.', '暂无归档帖子。')}</p>}
      </>}
    </div>
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </section>;
}
