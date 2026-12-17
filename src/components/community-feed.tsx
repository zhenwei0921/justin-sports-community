import { LocationPicker } from '@/components/location-picker';
import { Link } from '@tanstack/react-router';
import { useSocial } from '@/lib/social';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { AmbassadorStrip } from '@/components/ambassador-strip';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { SlidersHorizontal, ChevronDown, Sparkles, Search, Loader2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { CommunityComposer } from '@/components/community-composer';
import { PostCard } from '@/components/community-post';
import { ClubAnnouncementCard } from '@/components/club-announcement-card';
import { clubs } from '@/lib/clubs';
import { useClubAvatar } from '@/lib/club-avatar';
import { findMerchant, merchants, sports } from '@/lib/catalog';
import { useLang } from '@/lib/i18n';
import { useCommunity, type Member } from '@/lib/members';
import { useAccount } from '@/components/account-provider';
import { loadClubAnnouncements, loadMyClubs } from '@/lib/club-chat.functions';
import { DEFAULT_COMMUNITY_TAB, communityCategories, inferInterests, selectCommunityPosts, useCommunityText, useDeviceState, type CommunityTab, type CommunityPreferences } from '@/lib/community';
import { isReel } from '@/lib/reels';
import { recommendInterests } from '@/lib/recommendations.functions';
import { neighbourTab, usePrimarySwipe } from '@/lib/swipe-tabs';
export { Avatar, PostCard, postPhotos } from '@/components/community-post';

export function CommunityFeed({ selectedPost }: { selectedPost?: string }) {
  const t = useCommunityText();
  const { posts, findMember, error } = useCommunity();
  const [tab, setTab] = useState<CommunityTab>(DEFAULT_COMMUNITY_TAB);
  const { followed } = useSocial();
  const { user, actor } = useAccount();
  const [interests, setInterests] = useDeviceState<string[]>('justin-interests', []);
  const { lang } = useLang();
  const [city, setCity] = useDeviceState<string>('justin-community-city', '');
  const [category, setCategory] = useState('All');
  const [clubSport, setClubSport] = useState('All');
  const [videoOnly, setVideoOnly] = useState(false);
  const [sport, setSport] = useState('');
  const [sort, setSort] = useState<CommunityPreferences['sort']>('interests');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [edit, setEdit] = useState(false);
  const [draftInterests, setDraftInterests] = useState<string[]>([]);
  const myClubs = useServerFn(loadMyClubs);
  const clubAnnouncements = useServerFn(loadClubAnnouncements);
  const clubsQuery = useQuery({ queryKey: ['my-clubs', actor], queryFn: () => myClubs({ data: { identity: actor } }), enabled: !!user && !!actor });
  const announcementsQuery = useQuery({ queryKey: ['club-announcements', actor], queryFn: () => clubAnnouncements({ data: { identity: actor } }), enabled: !!user && !!actor && tab === 'Clubs' });
  const joined = useMemo(() => new Map((clubsQuery.data ?? []).filter(club => club.status === 'approved').map(club => [club.clubId, club.club.name])), [clubsQuery.data]);
  // The Clubs tab sorts by the club's own category (its sport) instead of the post topics.
  const clubSports = useMemo(() => { const m = new Map<string, string>(); for (const c of clubsQuery.data ?? []) if (c.status === 'approved' && c.club.sport) m.set(c.clubId, c.club.sport); return m; }, [clubsQuery.data]);
  const clubCategories = useMemo(() => ['All', ...sports.map(s => s.id).filter(id => [...clubSports.values()].includes(id))], [clubSports]);
  const onClubs = tab === 'Clubs';
  const clubAvatar = useClubAvatar();
  const [myClubsOpen, setMyClubsOpen] = useState(false);
  const joinedClubs = (clubsQuery.data ?? []).filter(c => c.status === 'approved').map(c => ({ id: c.clubId, name: c.club.name, sport: c.club.sport ?? '', logo: (findMerchant(c.clubId)?.image ?? '') }));
  const inClubSport = (clubId: string) => clubSport === 'All' || clubSports.get(clubId) === clubSport;
  const [engageTick, setEngageTick] = useState(0);
  useEffect(() => { const bump = () => setEngageTick(n => n + 1); window.addEventListener('justin-social', bump); return () => window.removeEventListener('justin-social', bump); }, []);
  const autoInterests = useMemo(() => {
    if (interests.length) return [] as string[];
    let engaged: string[] = [];
    try { engaged = posts.filter(p => { const raw = localStorage.getItem(`justin-post-actions-${p.id}`); if (!raw) return false; const v = JSON.parse(raw) as { liked?: boolean; saved?: boolean }; return Boolean(v.liked || v.saved); }).map(p => p.id); } catch { engaged = []; }
    return inferInterests(posts, followed, engaged);
  }, [interests, posts, followed, engageTick]);
  const wantedSports = interests.length ? interests : autoInterests;
  const suggestedClubs = merchants.filter(m => (m.kind === 'club' || m.kind === 'academy') && !joined.has(m.id))
    .sort((a, b) => (wantedSports.includes(b.sport) ? 1 : 0) - (wantedSports.includes(a.sport) ? 1 : 0) || b.followers - a.followers).slice(0, 6);
  const recommendInterestsFn = useServerFn(recommendInterests);
  const [aiBusy, setAiBusy] = useState(false);
  async function aiRecommend() {
    setAiBusy(true);
    const candidates = [...sports.map(x => x.id), ...communityCategories.filter(c => c !== 'All')];
    try {
      const res = user ? await recommendInterestsFn({ data: { candidates, learned: autoInterests } }) : { interests: autoInterests };
      if (res.interests.length) { setInterests(res.interests); setSort('interests'); }
    } catch { if (autoInterests.length) { setInterests(autoInterests); setSort('interests'); } } finally { setAiBusy(false); }
  }
  const shown = selectCommunityPosts(posts, tab, followed, { interests: interests.length ? interests : autoInterests, city, category: onClubs ? 'All' : category, sport, sort, clubIds: [...joined.keys()].filter(inClubSport) })
    .map(post => tab === 'Clubs' ? { ...post, club: joined.get(post.memberId) ?? findMerchant(post.memberId)?.name ?? post.memberId } : post);
  const announcements = announcementsQuery.data ?? [];
  type FeedItem = { kind: 'post'; at: number; post: typeof shown[number] } | { kind: 'forum'; at: number; forum: typeof announcements[number] };
  // Clubs tab mixes joined-club posts with forum announcements and member topics, newest first; other tabs keep their own order.
  const items: FeedItem[] = tab === 'Clubs'
    ? [...shown.map(post => ({ kind: 'post' as const, at: post.createdAt ?? 0, post })), ...announcements.filter(forum => inClubSport(forum.clubId)).map(forum => ({ kind: 'forum' as const, at: Date.parse(forum.createdAt), forum }))].sort((a, b) => b.at - a.at)
    : shown.map(post => ({ kind: 'post' as const, at: 0, post }));
  // The Video sub tab shows reels only, in the same two-column wall; normal video posts stay in the ordinary feed.
  const sorted = videoOnly && !onClubs ? items.filter(item => item.kind === 'post' && isReel(item.post)) : items;
  // Liking, saving or commenting refetches the posts and changes their counts; the wall keeps its order for the same filters so nothing moves under the thumb. Brand-new posts still land on top.
  const view = [tab, category, clubSport, videoOnly, sport, sort, city, interests.join(','), joined.size].join('|');
  const order = useRef<{ view: string; rank: Map<string, number> }>({ view: '', rank: new Map() });
  const keyOf = (item: FeedItem) => item.kind === 'post' ? item.post.id : `forum:${item.forum.id}`;
  const feed = order.current.view === view
    ? (() => { const rank = order.current.rank; const known = sorted.filter(i => rank.has(keyOf(i))).sort((a, b) => rank.get(keyOf(a))! - rank.get(keyOf(b))!); return [...sorted.filter(i => !rank.has(keyOf(i))), ...known]; })()
    : sorted;
  if (feed.length || order.current.view !== view) order.current = { view, rank: new Map(feed.map((item, i) => [keyOf(item), i])) };
  useEffect(() => { if (selectedPost && posts.some(p => p.id === selectedPost)) document.getElementById(selectedPost)?.scrollIntoView({ block: 'center' }); }, [selectedPost, posts.length]);
  // A sideways swipe moves between the main tabs (Explore, Following, Nearby, Clubs); the topic strip only listens to swipes that start on it at the top of the page.
  const primary = ['Explore', 'Following', 'Nearby', 'Clubs'] as const;
  const goPrimary = (value: typeof primary[number]) => setTab(value);
  // At the very top the topic strip is on screen, so a swipe that starts on it moves between topics; anywhere else (or once scrolled down) it moves between the main tabs.
  const swipe = usePrimarySwipe((direction, level) => {
    if (level === 'sub') { if (onClubs) { const next = neighbourTab(clubCategories, clubSport, direction); if (next) setClubSport(next); return; } const next = neighbourTab(communityCategories, category, direction); if (next) { setCategory(next); setVideoOnly(false); } return; }
    const next = neighbourTab(primary, tab, direction); if (next) goPrimary(next);
  }, '.plaza-interest-row');
  const activeFilters = (city ? 1 : 0) + (sport ? 1 : 0) + (sort !== 'interests' ? 1 : 0);
  useEffect(() => { document.querySelector('.plaza-categories .is-active')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [category, clubSport, tab]);
  function author(id: string): Member | undefined {
    const member = findMember(id); if (member) return member;
    const merchant = merchants.find(m => m.id === id);
    const name = merchant?.name ?? joined.get(id);
    if (!name) return undefined;
    return { id, name, handle: `@${id}`, badge: merchant?.kind === 'academy' ? 'Academy' : merchant?.kind === 'venue' ? 'Venue' : 'Club', bio: merchant?.bio ?? '', clubs: [], avatar: merchant?.image ?? '', sessions: 0, followers: merchant?.followers ?? 0, following: 0 };
  }
  return <section id="feed" className="site-container plaza-page" {...swipe}>
    <header className="plaza-heading"><div><p className="section-label">JustIn Sports</p><h1>{t('Community')}<span>.</span></h1></div><CommunityComposer /></header>
    <div className="plaza-sticky"><div className="plaza-topbar"><div className="plaza-tabs" role="tablist" aria-label={t('Community')}>{(['Explore', 'Following', 'Nearby', 'Clubs'] as const).map(value => <Button key={value} variant="ghost" role="tab" aria-selected={tab === value} className={tab === value ? 'is-active' : ''} onClick={() => goPrimary(value)}>{t(value)}</Button>)}</div><Link to="/search" className="plaza-search" aria-label={lang === 'zh' ? '搜索' : 'Search'}><Search size={19} /></Link></div></div>
    <>
    {/* Not sticky on purpose: the topic strip and filters scroll away with the feed and only come back at the top. */}
    <div className="plaza-interest-row"><div className="plaza-categories">{onClubs ? clubCategories.map(id => <Button key={id} variant="ghost" aria-pressed={clubSport === id} className={clubSport === id ? 'is-active' : ''} onClick={() => setClubSport(id)}>{id === 'All' ? t('All') : lang === 'zh' ? (sports.find(x => x.id === id)?.zh ?? t(sports.find(x => x.id === id)?.name ?? id)) : t(sports.find(x => x.id === id)?.name ?? id)}</Button>) : communityCategories.map(c => <Fragment key={c}><Button variant="ghost" aria-pressed={category === c && !videoOnly} className={category === c && !videoOnly ? 'is-active' : ''} onClick={() => { setCategory(c); setVideoOnly(false); }}>{t(c)}</Button>{c === 'All' && <Button variant="ghost" aria-pressed={videoOnly} className={videoOnly ? 'is-active' : ''} onClick={() => { setCategory('All'); setVideoOnly(true); }}>{t('Video')}</Button>}</Fragment>)}</div><Button variant="outline" size="sm" className={`plaza-filter-toggle${filtersOpen ? ' is-open' : ''}`} aria-expanded={filtersOpen} aria-controls="plaza-filter-panel" onClick={() => setFiltersOpen(value => !value)}><SlidersHorizontal size={16} /><span>{t('Filter')}</span>{activeFilters > 0 && <b>{activeFilters}</b>}<ChevronDown size={14} /></Button></div>
    {filtersOpen && <div id="plaza-filter-panel" className="plaza-filter-panel">
      <div className="plaza-filter-field"><span>{t('City')}</span><LocationPicker value={city} onChange={setCity} zh={lang === 'zh'} label={t('City')} /></div>
      <label><span>{t('Sport')}</span><select value={sport} onChange={e => setSport(e.target.value)}><option value="">{t('All sports')}</option>{sports.map(c => <option key={c.id} value={c.id}>{t(c.name)}</option>)}</select></label>
      <label><span>{t('Sort posts')}</span><select value={sort} onChange={e => setSort(e.target.value as CommunityPreferences['sort'])}><option value="interests">{t('Interest-based')}</option><option value="popular">{t('Popular')}</option><option value="latest">{t('Latest')}</option></select></label>
      <Button variant="sport" size="sm" disabled={aiBusy} onClick={() => void aiRecommend()}>{aiBusy ? <Loader2 className="animate-spin" size={15} /> : <Sparkles size={15} />}{t('AI recommend')}</Button>
      <Button variant="outline" size="sm" onClick={() => { setDraftInterests(interests); setEdit(true); }}>{t('Edit interests')}</Button>
      {sort === 'interests' && <p role="status"><Sparkles size={14} />{interests.length ? `${t('Sorted by your interests')}: ${interests.map(i => t(sports.find(x => x.id === i)?.name ?? i)).join(', ')}` : autoInterests.length ? t('Auto-sorted by what you like and follow') : t('Tap AI recommend to personalise your feed')}</p>}
    </div>}
    </>
    <>
    {onClubs && <section className="plaza-myclubs" aria-label={t('My clubs')}>
      <Button variant={myClubsOpen ? 'sport' : 'outline'} size="sm" aria-expanded={myClubsOpen} onClick={() => setMyClubsOpen(v => !v)}><Users size={15} />{t('My clubs')}{joined.size > 0 ? ` · ${joined.size}` : ''}</Button>
      {myClubsOpen && <div className="plaza-myclubs-panel">
        <h3>{t('Joined communities')}</h3>
        {!user ? <p>{t('Sign in to see your clubs')}</p> : joinedClubs.length ? <ul>{joinedClubs.map(c => <li key={c.id}><Link to="/communities/$id" params={{ id: c.id }}><img src={clubAvatar(c.id, c.logo, c.sport)} alt="" loading="lazy" /><span><strong>{c.name}</strong><small>{c.sport ? t(sports.find(x => x.id === c.sport)?.name ?? c.sport) : ''}</small></span></Link></li>)}</ul> : <p>{t('You have not joined any community yet.')}</p>}
        <h3>{t('Recommended communities')}</h3>
        {suggestedClubs.length ? <ul>{suggestedClubs.map(m => <li key={m.id}><Link to="/communities/$id" params={{ id: m.id }}><img src={clubAvatar(m.id, m.image, m.sport)} alt="" loading="lazy" /><span><strong>{m.name}</strong><small>{t(sports.find(x => x.id === m.sport)?.name ?? m.sport)} · {m.region}</small></span></Link></li>)}</ul> : <p>{t('No more communities to recommend.')}</p>}
      </div>}
    </section>}
    {category === 'AI Ambassador' && <AmbassadorStrip zh={lang === 'zh'} />}
    {error && <p role="alert">{error}</p>}
    {tab === 'Clubs' && !user && <div className="arena-empty"><h2>{t('Sign in to see your clubs')}</h2><Button asChild variant="sportOutline"><Link to="/auth" search={{ mode: 'signin', redirect: '/community' }}>{t('Sign in')}</Link></Button></div>}
    {tab === 'Clubs' && user && announcementsQuery.isFetching && <p role="status">{t('Loading…')}</p>}
    <div className="plaza-matrix" role="tabpanel" aria-label={t(tab)}>{[0, 1].map(column => <div className="plaza-column" key={column}>{feed.filter((_, i) => i % 2 === column).map(item => { if (item.kind === 'forum') return <ClubAnnouncementCard key={item.forum.id} item={item.forum} identity={actor} />; const member = author(item.post.memberId); return member ? <PostCard key={item.post.id} post={item.post} member={member} compact manage /> : null; })}</div>)}</div>
    {!feed.length && !(tab === 'Clubs' && !videoOnly && announcements.length) && <div className="arena-empty"><h2>{videoOnly ? t('No videos yet.') : tab === 'Clubs' ? (user ? t('No club posts yet.') : t('Sign in to see your clubs')) : t('No posts here yet.')}</h2>{tab === 'Clubs' ? <Button asChild variant="outline"><Link to="/arena">{t('Find clubs')}</Link></Button> : null}{tab === 'Following' && <Button variant="outline" onClick={() => { setTab('Explore'); setCategory('All'); setSport(''); }}>{t('Find people')}</Button>}</div>}
    </>
    <Dialog open={edit} onOpenChange={setEdit}><DialogContent className="phase-dialog"><DialogTitle>{t('Your interests')}</DialogTitle><DialogDescription>{t('Pick topics and sports. Matching posts are recommended first.')}</DialogDescription><div className="interest-choices">{[...clubs.map(c => c.id), ...communityCategories.filter(c => c !== 'All')].map(interest => <label key={interest}><input type="checkbox" checked={draftInterests.includes(interest)} onChange={e => setDraftInterests(previous => e.target.checked ? [...previous, interest] : previous.filter(x => x !== interest))} />{t(clubs.find(c => c.id === interest)?.name ?? interest)}</label>)}</div><Button onClick={() => { setInterests(draftInterests); setEdit(false); }}>{t('Apply')}</Button></DialogContent></Dialog>
  </section>;
}
