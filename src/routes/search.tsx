import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ChevronLeft, Clock, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PostCard } from '@/components/community-post';
import { PersonLink } from '@/components/person-link';
import { QuickCheckout } from '@/components/quick-checkout';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { useCommunity, members, merchantMember, type Member } from '@/lib/members';
import { merchants, sportName } from '@/lib/catalog';
import { useNow } from '@/hooks/use-now';
import { eventLifecycle } from '@/lib/club-schedule';
import { useHiddenCatalog } from '@/hooks/use-catalog-states';
import { eventOffer, merchantOffers, useArenaEvents, type Offer } from '@/lib/phase-two';
import { listMemberClubs } from '@/lib/member-clubs.functions';
import { listShopProducts } from '@/lib/shop-products.functions';
import { productOffer } from '@/lib/shop-products';
import { searchChatPeople } from '@/lib/inbox.functions';
import { useDeviceState } from '@/lib/community';
import { addRecentSearch, hotSearches, matchesQuery, searchTabs, type SearchTab } from '@/lib/discovery';

export const Route = createFileRoute('/search')({
  validateSearch: (s: Record<string, unknown>): { q?: string; tab?: SearchTab } => ({
    ...(typeof s['q'] === 'string' && s['q'] ? { q: s['q'].slice(0, 60) } : {}),
    ...((searchTabs as readonly string[]).includes(String(s['tab'])) ? { tab: s['tab'] as SearchTab } : {}),
  }),
  head: () => ({ meta: [
    { title: 'Search | JustIn Sports' },
    { name: 'description', content: 'Search posts, events, people, clubs and products across JustIn Sports.' },
    { property: 'og:title', content: 'Search | JustIn Sports' },
    { property: 'og:description', content: 'Find posts, events, people, clubs and products.' },
  ] }),
  component: SearchPage,
});

type Person = { id: string; name: string; avatar?: string | undefined; note: string };

function SearchPage() {
  const { q = '', tab = 'all' } = Route.useSearch();
  const navigate = useNavigate({ from: '/search' });
  const zh = useLang().lang === 'zh';
  const tx = (en: string, ch: string) => (zh ? ch : en);
  const [text, setText] = useState(q);
  const [recent, setRecent] = useDeviceState<string[]>('justin-recent-searches', []);
  const [offer, setOffer] = useState<Offer | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const { user, actor } = useAccount();
  const { posts, findMember } = useCommunity();
  const { events } = useArenaEvents();
  const hiddenCatalog = useHiddenCatalog();
  const nowMs = useNow();
  const loadClubs = useServerFn(listMemberClubs); const loadProducts = useServerFn(listShopProducts); const findPeople = useServerFn(searchChatPeople);
  const clubs = useQuery({ queryKey: ['member-clubs'], queryFn: () => loadClubs() });
  const listed = useQuery({ queryKey: ['shop-products'], queryFn: () => loadProducts() });
  const realPeople = useQuery({ queryKey: ['search-people', actor, q], queryFn: () => findPeople({ data: { identity: actor, query: q } }), enabled: !!user && !!actor && !!q });

  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => { setText(q); }, [q]);
  // Typing updates results after a short pause, so results follow the keyboard without a search per keystroke.
  useEffect(() => {
    const next = text.trim(); if (next === q) return;
    const timer = window.setTimeout(() => void navigate({ to: '.', search: prev => ({ ...(prev.tab ? { tab: prev.tab } : {}), ...(next ? { q: next } : {}) }), replace: true }), 250);
    return () => window.clearTimeout(timer);
  }, [text, q, navigate]);
  const remember = (value: string) => { const next = addRecentSearch(recent, value); localStorage.setItem('justin-recent-searches', JSON.stringify(next)); setRecent(next); };
  const run = (value: string) => { setText(value); remember(value); void navigate({ to: '.', search: prev => ({ ...prev, q: value }), replace: true }); };
  const back = () => { if (window.history.length > 1) window.history.back(); else void navigate({ to: '/community' }); };

  const clubList = clubs.data ?? [];
  const author = (id: string): Member | undefined => {
    const known = findMember(id) ?? merchantMember(id); if (known) return known;
    const club = clubList.find(c => c.id === id);
    return club ? { id, name: club.name, handle: `@${id}`, badge: 'Club', bio: club.bio ?? '', clubs: [], avatar: club.logo ?? '', sessions: 0, followers: 0, following: 0 } : undefined;
  };
  const foundPosts = q ? posts.flatMap(post => { const member = author(post.memberId); return member && matchesQuery(q, post.text, sportName(post.sport), post.category, post.region, member.name) ? [{ post, member }] : []; }) : [];
  const foundEvents = q ? events.filter(e => !hiddenCatalog.has(e.id) && eventLifecycle(e.date, nowMs, e.endsAt) === 'ongoing' && matchesQuery(q, e.title, sportName(e.sport), e.region, e.place, e.host, e.description)) : [];
  const people: Person[] = [];
  const addPerson = (p: Person) => { if (!people.some(x => x.id === p.id)) people.push(p); };
  if (q) {
    (realPeople.data ?? []).forEach(p => addPerson({ id: p.key, name: p.name, avatar: p.avatar, note: p.badge ?? '' }));
    members.filter(m => matchesQuery(q, m.name, m.handle, m.badge)).forEach(m => addPerson({ id: m.id, name: m.name, avatar: m.avatar, note: m.badge }));
    merchants.filter(m => matchesQuery(q, m.name, sportName(m.sport), m.region)).forEach(m => addPerson({ id: m.id, name: m.name, avatar: m.image, note: `${m.kind === 'academy' ? tx('Academy', '学院') : tx('Club', '俱乐部')} · ${m.region}` }));
    clubList.filter(c => matchesQuery(q, c.name, sportName(c.sport), c.region)).forEach(c => addPerson({ id: c.id, name: c.name, avatar: c.logo || c.cover, note: `${tx('Club', '俱乐部')} · ${c.region}` }));
  }
  const products: Offer[] = q ? [...(listed.data ?? []).map(productOffer), ...merchantOffers.filter(o => o.kind === 'product' || o.kind === 'membership')].filter(o => matchesQuery(q, o.title, o.description)) : [];
  const counts: Record<SearchTab, number> = { all: foundPosts.length + foundEvents.length + people.length + products.length, posts: foundPosts.length, events: foundEvents.length, people: people.length, store: products.length };
  const labels: Record<SearchTab, string> = { all: tx('All', '全部'), posts: tx('Posts', '贴文'), events: tx('Events', '活动'), people: tx('People & Clubs', '人物与俱乐部'), store: tx('Store', '商城') };
  const all = tab === 'all';
  const more = (target: SearchTab, total: number) => all && total > 4 ? <Link to="/search" search={{ q, tab: target }} replace className="search-more">{tx(`See all ${total}`, `查看全部 ${total} 项`)}</Link> : null;
  const cut = <T,>(list: T[]) => (all ? list.slice(0, 4) : list);

  return <section className="site-container search-page">
    <form className="search-bar" role="search" onSubmit={e => { e.preventDefault(); if (text.trim()) run(text.trim()); input.current?.blur(); }}>
      <button type="button" aria-label={tx('Back', '返回')} onClick={back}><ChevronLeft size={24} /></button>
      <label><Search size={17} /><input ref={input} type="search" enterKeyHint="search" value={text} maxLength={60} onChange={e => setText(e.target.value)} placeholder={tx('Search posts, events, people, clubs', '搜索贴文、活动、人物、俱乐部')} aria-label={tx('Search', '搜索')} />
        {text && <button type="button" aria-label={tx('Clear', '清除')} onClick={() => { setText(''); input.current?.focus(); }}><X size={17} /></button>}</label>
    </form>
    {!q ? <div className="search-start">
      {!!recent.length && <div><header><h2>{tx('Recent', '最近搜索')}</h2><button type="button" onClick={() => { localStorage.removeItem('justin-recent-searches'); setRecent([]); }}>{tx('Clear all', '清空')}</button></header>
        <ul className="search-recent">{recent.map(item => <li key={item}><button type="button" onClick={() => run(item)}><Clock size={15} />{item}</button><button type="button" aria-label={tx(`Remove ${item}`, `删除 ${item}`)} onClick={() => { const next = recent.filter(x => x !== item); localStorage.setItem('justin-recent-searches', JSON.stringify(next)); setRecent(next); }}><X size={15} /></button></li>)}</ul></div>}
      <div><header><h2>{tx('Popular', '热门搜索')}</h2></header><div className="search-tags">{hotSearches.map(tag => <button type="button" key={tag} onClick={() => run(tag)}>#{tag.replace(/\s+/g, '')}</button>)}</div></div>
    </div> : <>
      <nav className="search-tabs" aria-label={tx('Result types', '结果分类')}>{searchTabs.map(x => <Link key={x} to="/search" search={{ q, tab: x }} replace className={x === tab ? 'is-active' : ''}>{labels[x]}{counts[x] > 0 && <small>{counts[x]}</small>}</Link>)}</nav>
      {counts[tab] === 0 && <div className="arena-empty"><h2>{tx('No results', '没有找到结果')}</h2><p>{tx('Try another word or a shorter one.', '换一个词或缩短关键词试试。')}</p></div>}
      {(all || tab === 'people') && !!people.length && <section className="search-group"><header><h2>{labels.people}</h2>{more('people', people.length)}</header>
        <ul className="search-people">{cut(people).map(p => <li key={p.id}><PersonLink id={p.id} name={p.name} avatar={p.avatar} size={44} className="search-person" /><small>{p.note}</small></li>)}</ul></section>}
      {(all || tab === 'events') && !!foundEvents.length && <section className="search-group"><header><h2>{labels.events}</h2>{more('events', foundEvents.length)}</header>
        <ul className="search-rows">{cut(foundEvents).map(e => <li key={e.id}><button type="button" onClick={() => setOffer(eventOffer(e))}>{e.image ? <img src={e.image} alt="" loading="lazy" /> : <span className="search-thumb" aria-hidden="true" />}<span><strong>{e.title}</strong><small>{sportName(e.sport)} · {e.region}</small><small>{e.date} · {e.place}</small></span><b>{e.price ? `RM ${e.price}` : tx('Free', '免费')}</b></button></li>)}</ul></section>}
      {(all || tab === 'store') && !!products.length && <section className="search-group"><header><h2>{labels.store}</h2>{more('store', products.length)}</header>
        <ul className="search-rows">{cut(products).map(o => <li key={o.id}><button type="button" onClick={() => setOffer(o)}>{o.image ? <img src={o.image} alt="" loading="lazy" /> : <span className="search-thumb" aria-hidden="true" />}<span><strong>{o.title}</strong><small>{o.description}</small></span><b>RM {o.price}</b></button></li>)}</ul></section>}
      {(all || tab === 'posts') && !!foundPosts.length && <section className="search-group"><header><h2>{labels.posts}</h2>{more('posts', foundPosts.length)}</header>
        <div className="plaza-matrix">{[0, 1].map(column => <div className="plaza-column" key={column}>{cut(foundPosts).filter((_, i) => i % 2 === column).map(({ post, member }) => <PostCard key={post.id} post={post} member={member} compact />)}</div>)}</div></section>}
    </>}
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
    {!user && !!q && <p className="search-hint">{tx('Sign in to also find members by name.', '登录后还可以按名字搜索会员。')} <Button asChild variant="link" size="sm"><Link to="/auth" search={{ mode: 'signin', redirect: '/search' }}>{tx('Sign in', '登录')}</Link></Button></p>}
  </section>;
}
