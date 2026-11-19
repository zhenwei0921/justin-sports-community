import { Link } from '@tanstack/react-router';
import { useSocial } from '@/lib/social';
import { useEffect, useState } from 'react';
import { SlidersHorizontal, MapPin, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { CommunityComposer } from '@/components/community-composer';
import { PostCard } from '@/components/community-post';
import { clubs } from '@/lib/clubs';
import { merchants, regions, type Region } from '@/lib/catalog';
import { useCommunity, type Member } from '@/lib/members';
import { DEFAULT_COMMUNITY_TAB, communityCategories, selectCommunityPosts, useCommunityText, useDeviceState, type CommunityTab, type CommunityPreferences } from '@/lib/community';
export { Avatar, PostCard, postPhotos } from '@/components/community-post';

export function CommunityFeed({ selectedPost }: { selectedPost?: string }) {
  const t = useCommunityText();
  const { posts, findMember, error } = useCommunity();
  const [tab, setTab] = useState<CommunityTab>(DEFAULT_COMMUNITY_TAB);
  const { followed } = useSocial();
  const [interests, setInterests] = useDeviceState<string[]>('justin-interests', []);
  const [city, setCity] = useDeviceState<Region>('justin-community-city', 'Kuala Lumpur');
  const [category, setCategory] = useState('All');
  const [sport, setSport] = useState('');
  const [media, setMedia] = useState<'All' | 'Photos' | 'Videos'>('All');
  const [sort, setSort] = useState<CommunityPreferences['sort']>('interests');
  const [edit, setEdit] = useState(false);
  const [draftInterests, setDraftInterests] = useState<string[]>([]);
  const shown = selectCommunityPosts(posts, tab, followed, { interests, city, category, sport, sort, media, clubIds: followed.filter(id => merchants.some(m => m.id === id)) });
  useEffect(() => { if (selectedPost && posts.some(p => p.id === selectedPost)) document.getElementById(selectedPost)?.scrollIntoView({ block: 'center' }); }, [selectedPost, posts.length]);
  function author(id: string): Member | undefined {
    const member = findMember(id); if (member) return member;
    const merchant = merchants.find(m => m.id === id);
    return merchant ? { id, name: merchant.name, handle: `@${id}`, badge: 'Academy', bio: merchant.bio, clubs: [], avatar: merchant.image ?? '', sessions: 0, followers: merchant.followers, following: 0 } : undefined;
  }
  return <section id="feed" className="site-container plaza-page">
    <header className="plaza-heading"><div><p className="section-label">JustIn Sports</p><h1>{t('Community')}<span>.</span></h1></div><CommunityComposer /></header>
    <div className="plaza-topbar"><div className="plaza-tabs" role="tablist" aria-label={t('Community')}>{(['Explore', 'Following', 'Clubs', 'Nearby'] as const).map(value => <Button key={value} variant="ghost" role="tab" aria-selected={tab === value} className={tab === value ? 'is-active' : ''} onClick={() => setTab(value)}>{t(value)}</Button>)}</div><label className="plaza-city"><MapPin size={16} /><select aria-label={t('City')} value={city} onChange={e => setCity(e.target.value as Region)}>{regions.map(r => <option key={r} value={r}>{t(r)}</option>)}</select></label></div>
    <div className="plaza-interest-row"><div className="plaza-categories">{communityCategories.map(c => <Button variant="ghost" key={c} aria-pressed={category === c} className={category === c ? 'is-active' : ''} onClick={() => setCategory(c)}>{t(c)}</Button>)}</div><Button variant="outline" size="icon" title={t('Edit interests')} aria-label={t('Edit interests')} onClick={() => { setDraftInterests(interests); setEdit(true); }}><SlidersHorizontal size={18} /></Button></div>
    <div className="plaza-filter-row"><div className="plaza-categories">{(['All', 'Photos', 'Videos'] as const).map(m => <Button variant="ghost" key={m} aria-pressed={media === m} className={media === m ? 'is-active' : ''} onClick={() => setMedia(m)}>{t(m === 'All' ? 'All media' : m)}</Button>)}</div><span><Sparkles size={15} />{t('Interest sorting preview · AI in Phase 4')}</span><div><select aria-label={t('Sport')} value={sport} onChange={e => setSport(e.target.value)}><option value="">{t('All sports')}</option>{clubs.map(c => <option key={c.id} value={c.id}>{t(c.name)}</option>)}</select><select aria-label={t('Sort posts')} value={sort} onChange={e => setSort(e.target.value as CommunityPreferences['sort'])}><option value="interests">{t('Interest-based')}</option><option value="popular">{t('Popular')}</option><option value="latest">{t('Latest')}</option></select></div></div>
    {error && <p role="alert">{error}</p>}
    <div className="plaza-matrix" role="tabpanel" aria-label={t(tab)}>{[0, 1].map(column => <div className="plaza-column" key={column}>{shown.filter((_, i) => i % 2 === column).map(post => { const member = author(post.memberId); return member ? <PostCard key={post.id} post={post} member={member} compact /> : null; })}</div>)}</div>
    {!shown.length && <div className="arena-empty"><h2>{t('No posts here yet.')}</h2>{tab === 'Clubs' && <Button asChild variant="outline"><Link to="/arena">{t('Find clubs')}</Link></Button>}{tab === 'Following' && <Button variant="outline" onClick={() => { setTab('Explore'); setCategory('All'); setSport(''); }}>{t('Find people')}</Button>}</div>}
    <Dialog open={edit} onOpenChange={setEdit}><DialogContent className="phase-dialog"><DialogTitle>{t('Your interests')}</DialogTitle><DialogDescription>{t('Interest sorting preview · AI in Phase 4')}</DialogDescription><div className="interest-choices">{[...clubs.map(c => c.id), ...communityCategories.filter(c => c !== 'All')].map(interest => <label key={interest}><input type="checkbox" checked={draftInterests.includes(interest)} onChange={e => setDraftInterests(previous => e.target.checked ? [...previous, interest] : previous.filter(x => x !== interest))} />{t(clubs.find(c => c.id === interest)?.name ?? interest)}</label>)}</div><Button onClick={() => { setInterests(draftInterests); setEdit(false); }}>{t('Apply')}</Button></DialogContent></Dialog>
  </section>;
}
