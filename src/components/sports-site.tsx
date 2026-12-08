import { sportWordmarks } from '@/lib/catalog';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { sports, merchantsFor, sportIntro, genericIntro, type Sport, type Merchant } from '@/lib/catalog';
import { SliderRow } from '@/components/slider-row';
import { JoinButton } from '@/components/join-form';
import { useCommunity } from '@/lib/members';
import { ArrowDown, ArrowRight, ArrowUpRight, Asterisk, ChevronDown, Heart, Menu, Users, X, Zap, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { clubs, academyAgeRange, taekwondoTenets, type ClubId } from '@/lib/clubs';
import logo from '@/assets/justin-logo.jpg.asset.json';
import { programmePhotos, communityPhotos } from '@/lib/programme-photos';
import { AmbassadorSport } from '@/components/ambassador';
import { EnlargablePhoto } from '@/components/photo-viewer';
import { useLang, LangToggle } from '@/lib/i18n';
import { useAccount } from '@/components/account-provider';
import { LogOut, Smartphone, UserRound } from 'lucide-react';
import { InboxLink } from '@/components/inbox-link';
import { ClubLevelBadge } from '@/components/club-share-card';
import { useAppExperience } from '@/components/app-experience';

export function Brand() {
  const path = useRouterState({ select: s => s.location.pathname });
  const seg = path.startsWith('/sports/') ? path.split('/')[2] : path.split('/')[1];
  const sport = sports.find(s => s.id === seg);
  if (sport && sportWordmarks.includes(sport.id)) return <Link to="/" className="wordmark brand-wordmark" aria-label="JustIn Sports home"><img src={`/wordmarks/${sport.id}.jpg`} alt={`JustIn ${sport.name}`} width={268} height={150} /></Link>;
  if (sport) return <Link to="/" className="wordmark brand-sport" aria-label="JustIn Sports home"><span>JustIn</span> {sport.name}</Link>;
  return <Link to="/" className="wordmark" aria-label="JustIn Sports home"><img src={logo.url} alt="JustIn Sports" width={168} height={72} className="h-12 w-32 object-contain" /></Link>;
}
export function Header() {
  const [open, setOpen] = useState(false);
  const [sportsOpen, setSportsOpen] = useState(false);
  const { t, lang } = useLang();
  const { user, account, identity, switchIdentity, signOut } = useAccount();
  const { appMode, toggleAppMode } = useAppExperience();
  return <header className="site-header">
    <div className="site-container header-inner">
      <Brand />
      <nav className="desktop-nav" aria-label="Main navigation">
        <Link to="/" activeOptions={{ exact: true }}>{t('Home')}</Link>
        <div className={`nav-dropdown${sportsOpen ? ' is-open' : ''}`}>
          <button type="button" aria-expanded={sportsOpen} aria-haspopup="true" onClick={() => setSportsOpen(v => !v)}>{t('Sports')}<ChevronDown size={14} /></button>
          <div className="nav-dropdown-menu" role="menu">
            <Link to="/sports" role="menuitem" onClick={() => setSportsOpen(false)}>{t('All sports')}</Link>
            {clubs.map(c => <Link key={c.id} to={c.path} role="menuitem" onClick={() => setSportsOpen(false)}>{t(c.name)}</Link>)}
          </div>
        </div>
        <Link to="/community">{t('Community')}</Link>
        <Link to="/arena">{t('Arena')}</Link>
        <Link to="/store">{t('Store')}</Link>
      </nav>
      <LangToggle />
      {user && <InboxLink />}
      <Button variant="ghost" size="icon" className="app-mode-toggle" aria-label={appMode ? 'Back to website' : 'Open App mode'} aria-pressed={appMode} title={appMode ? 'Back to website' : 'Open App mode'} onClick={toggleAppMode}><Smartphone /></Button>
      {user ? <div className="header-join flex items-center gap-2"><Button variant="sportOutline" asChild><Link to="/members/$id" params={{ id: identity || user.id }}><UserRound />{lang === 'zh' ? '我的主页' : 'My Profile'}</Link></Button><Button variant="ghost" size="icon" aria-label={lang === 'zh' ? '登出' : 'Sign Out'} onClick={() => void signOut()}><LogOut /></Button></div> : <><Button variant="ghost" asChild className="header-join"><Link to="/auth" search={{mode:'signin',redirect:'/my-profile'}}>{lang === 'zh' ? '登录' : 'Sign In'}</Link></Button><Button variant="sport" asChild className="header-join"><Link to="/auth" search={{mode:'signup',redirect:'/my-profile'}}>{t('Find your community')} <ArrowUpRight /></Link></Button></>}
      <Button variant="ghost" size="icon" className="menu-toggle" aria-label={open ? t('Close menu') : t('Open menu')} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</Button>
    </div>
    {open && <nav className="mobile-nav" aria-label="Mobile navigation">
      <Link to="/" onClick={() => setOpen(false)}>{t('Home')}</Link>
      <button type="button" className="mobile-nav-group" aria-expanded={sportsOpen} onClick={() => setSportsOpen(v => !v)}>{t('Sports')}<ChevronDown size={16} /></button>
      {sportsOpen && <div className="mobile-nav-sub"><Link to="/sports" onClick={() => setOpen(false)}>{t('All sports')}</Link>{clubs.map(c => <Link key={c.id} to={c.path} onClick={() => setOpen(false)}>{t(c.name)}</Link>)}</div>}
      <Link to="/community" onClick={() => setOpen(false)}>{t('Community')}</Link>
      <Link to="/arena" onClick={() => setOpen(false)}>{t('Arena')}</Link>
      <Link to="/store" onClick={() => setOpen(false)}>{t('Store')}</Link>
      {user && <Link to="/inbox" search={{tab:'messages',thread:undefined}} onClick={() => setOpen(false)}>{lang === 'zh' ? '收件箱' : 'Inbox'}</Link>}
      {user ? <><Link to="/members/$id" params={{ id: identity || user.id }} onClick={() => setOpen(false)}>{lang === 'zh' ? '我的主页' : 'My Profile'}</Link><Button variant="ghost" onClick={() => {setOpen(false);void signOut();}}><LogOut />{lang === 'zh' ? '登出' : 'Sign Out'}</Button></> : <><Link to="/auth" search={{mode:'signin',redirect:'/my-profile'}} onClick={() => setOpen(false)}>{lang === 'zh' ? '登录' : 'Sign In'}</Link><Link to="/auth" search={{mode:'signup',redirect:'/my-profile'}} onClick={() => setOpen(false)}>{t('Join us now')}</Link></>}
    </nav>}
    {!!account?.identities.length && <div className="site-container flex items-center gap-3 pb-2 text-sm"><label htmlFor="active-identity">{lang === 'zh' ? '当前身份' : 'Active identity'}</label><select id="active-identity" className="bg-background text-foreground border border-border rounded px-2 py-1" value={identity || user?.id} onChange={e => void switchIdentity(e.target.value)}><option value={user?.id}>{account.profile.name}</option>{account.identities.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></div>}
  </header>;
}
export function Footer() {
  const { t } = useLang();
 return <footer className="footer"><div className="site-container"><div className="footer-top"><Brand /><div className="footer-links">{clubs.map(c => <Link key={c.id} to={c.path}>{t(c.name)}</Link>)}</div><span className="text-xs text-muted-foreground">{t('More than a sport. A community.')}</span></div><div className="footer-bottom"><span>© {new Date().getFullYear()} JustIn Sports. {t('All rights reserved.')}</span><span>{t('Built on movement. Brought together by people.')}</span></div></div></footer>;
}
type StripItem = { en: string; ko?: string };
const defaultStripWords: StripItem[] = [{ en: 'MOVE TOGETHER' }, { en: 'GROW TOGETHER' }, { en: 'FIND YOUR PEOPLE' }, { en: 'JUSTIN SPORTS' }];
const taekwondoStripWords: StripItem[] = taekwondoTenets;
function StripTrack({ words, hidden }: { words: StripItem[]; hidden?: boolean }) {
  const { t } = useLang();
  return <div className="strip-track" aria-hidden={hidden || undefined}>{[...words, ...words].map((w, i) => <span key={i} className="strip-word">{t(w.en)}<Asterisk /></span>)}</div>;
}
export function MovementStrip({ variant }: { variant?: 'taekwondo' | undefined }) {
  const words = variant === 'taekwondo' ? taekwondoStripWords : defaultStripWords;
  const label = variant === 'taekwondo' ? 'The five tenets of Taekwondo: courtesy, integrity, perseverance, self-control, indomitable spirit' : 'Move together, grow together';
  return <div className="movement-strip" aria-label={label}><StripTrack words={words} /><StripTrack words={words} hidden /></div>;
}
export function ClubGrid({ exclude }: { exclude?: ClubId }) {
  const { t } = useLang();
 return <div className="club-grid">{clubs.filter(c => c.id !== exclude).map(c => <Link key={c.id} to={c.path} className="club-tile" aria-label={`Explore ${c.fullName}`}><img src={c.image} alt={`${c.name} community in action`} width={1024} height={1024} loading="lazy" /><span className="tile-number">0{clubs.indexOf(c) + 1}</span><span className="tile-tag">{t(c.tag)}</span><div className="tile-content"><h3>{t(c.name)}</h3><p>{t(c.line)}</p><ArrowUpRight className="tile-arrow" /></div></Link>)}</div>;
}
export function CommunitySection() {
  const { t } = useLang();
 const values = [{ icon: Users, title: 'Find your people', text: 'Different backgrounds. Shared passions. Real connections.' }, { icon: Zap, title: 'Bring your energy', text: 'Start where you are. Move at your pace. Make it yours.' }, { icon: Target, title: 'Grow with us', text: 'Every small step counts. Every shared win matters.' }, { icon: Heart, title: 'More than sport', text: 'The friendships stay long after the session ends.' }];
 return <section className="community-band section"><div className="site-container community-inner"><div><p className="section-label mb-4">{t('The JustIn spirit')}</p><h2 className="section-heading">{t('MORE THAN A SPORT.')}<br /><em>{t('A SENSE OF BELONGING.')}</em></h2><p className="community-copy">{t('We believe the best part of sport is the people you share it with. From your first kick to your next finish line, JustIn Sports brings us together to move, connect and grow.')}</p></div><div className="values">{values.map(v => <div key={v.title}><EnlargablePhoto photos={values.map((v, i) => ({ src: communityPhotos[i], caption: v.title }))} className="value-photo" src={communityPhotos[values.indexOf(v)]} alt={v.title} width={768} height={512} loading="lazy" /><v.icon className="value-icon" strokeWidth={1.5} /><h3>{t(v.title)}</h3><p>{t(v.text)}</p></div>)}</div></div></section>;
}
export function SportCard({ sport }: { sport: Sport }) {
  const { t, lang } = useLang();
  const label = lang === 'zh' && sport.zh ? sport.zh : t(sport.name);
  return <Link to="/sports/$id" params={{ id: sport.id }} className={`club-tile sport-card${sport.image ? '' : ' is-blank'}`} aria-label={sport.name}>{sport.image ? <img src={sport.image} alt={sport.name} width={1024} height={1024} loading="lazy" /> : <span className="sport-card-mark">{sport.name.slice(0, 2).toUpperCase()}</span>}<div className="tile-content"><h3>{label}</h3><ArrowUpRight className="tile-arrow" /></div></Link>;
}
/** The one club/academy card: official and member-created clubs share this markup so cover ratio, radius, padding and the level badge stay identical on every screen. */
export function ClubTile({ id, name, region, image, official }: { id: string; name: string; region: string; image?: string | undefined; official?: boolean | undefined }) {
  const { t } = useLang();
  return <Link to="/merchants/$id" params={{ id }} className="club-tile merchant-card">{image && <img src={image} alt={name} width={768} height={768} loading="lazy" />}{official && <span className="tile-tag">{t('Official')}</span>}<div className="tile-content"><h3>{name}</h3><p>{t(region)}</p><ClubLevelBadge clubId={id} compact /></div></Link>;
}
export function MerchantCard({ m }: { m: Merchant }) {
  return <ClubTile id={m.id} name={m.name} region={m.region} image={m.image} official={m.official} />;
}
export function ClubPage({ id }: { id: string }) {
  const { t, lang } = useLang();
  const sport = sports.find(s => s.id === id);
  const club = clubs.find(c => c.id === id);
  const { posts } = useCommunity();
  if (!sport) return null;
  const name = lang === 'zh' && sport.zh ? sport.zh : t(sport.name);
  const hot = [...posts].filter(p => p.sport === id && (p.image || p.photos?.length)).sort((a, b) => b.likes - a.likes).slice(0, 3);
  const clubList = merchantsFor(id, 'club');
  const academyList = merchantsFor(id, 'academy');
  return <>
    <section className="hero club-hero">{sport.image ? <img src={sport.image} alt={sport.name} width={1536} height={1024} className="hero-image" /> : <div className="hero-image sport-hero-blank" />}<div className="site-container hero-content"><p className="eyebrow"><span className="eyebrow-text"><span className="eyebrow-dot" />JUSTIN {sport.name.toUpperCase()}</span></p><h1 className="hero-title">{name.toUpperCase()}<em>.</em></h1><p className="hero-description">{t(club ? club.line : 'Coming soon to JustIn Sports.')}</p><div className="hero-actions">{club ? <JoinButton sport={id as ClubId} /> : <JoinButton />}</div></div></section>
    <MovementStrip variant={id === 'taekwondo' ? 'taekwondo' : undefined} />
    <section className="section site-container"><div className="section-head"><div><p className="section-label mb-4">{t('About the sport')}</p><h2 className="section-heading">{t('KNOW')} <em>{name.toUpperCase()}.</em></h2></div><p className="section-intro">{t(sportIntro[id] ?? genericIntro)}</p></div></section>
    {id === 'taekwondo' && <div className="site-container closing-band"><div><p className="section-label mb-2">{t('The spirit behind the sport')}</p><h2 className="closing-title">{t('THE FIVE')} <span className="text-primary">{t('TENETS.')}</span></h2><p className="tenet-index">{taekwondoTenets.map(t2 => <span className="tenet-index-item" key={t2.en}><em>·</em>{t(t2.en)}</span>)}</p></div><Button variant="sport" asChild><Link to="/taekwondo/tenets">{t('Read the five tenets')}<ArrowRight /></Link></Button></div>}
    {club && id !== 'taekwondo' && <section className="section site-container"><div className="section-head"><div><p className="section-label mb-4">{t('What brings us together')}</p><h2 className="section-heading">{t('YOUR SPORT.')} <em>{t('YOUR PEOPLE.')}</em></h2></div></div><div className="program-grid">{club.programs.map((p, i) => <article key={p.name} className="program-item"><EnlargablePhoto photos={club.programs.map((p, i) => ({ src: programmePhotos[club.id][i], caption: p.name }))} className="program-photo" src={programmePhotos[club.id][i]} alt={p.name} width={768} height={512} loading="lazy" /><span className="section-label">0{i + 1}</span><h3>{t(p.name)}</h3><p>{t(p.description)}</p></article>)}</div></section>}
    {id === 'taekwondo' && <section className="section site-container"><div className="section-head"><div><p className="section-label mb-4">{t('What brings us together')}</p><h2 className="section-heading">{t('YOUR SPORT.')} <em>{t('YOUR PEOPLE.')}</em></h2></div><p className="section-intro">{t('A shared passion is just the start. Show up for the sport and find a community to call your own.')}</p></div></section>}
    {clubList.length > 0 && <section className="section site-container"><div className="section-head"><div><p className="section-label mb-4">{t('Our Club')}</p><h2 className="section-heading">{t('CLUBS IN')} <em>{name.toUpperCase()}.</em></h2></div><Button variant="sportOutline" asChild><Link to="/arena" search={{ tab: 'club' }}>{t('Explore More Clubs')}<ArrowUpRight /></Link></Button></div><SliderRow label="Clubs">{clubList.map(m => <MerchantCard key={m.id} m={m} />)}</SliderRow></section>}
    {academyList.length > 0 && <section className="section site-container"><div className="section-head"><div><p className="section-label mb-4">{t('Our Academy')}</p><h2 className="section-heading">{t('ACADEMIES IN')} <em>{name.toUpperCase()}.</em></h2></div><Button variant="sportOutline" asChild><Link to="/arena" search={{ tab: 'academy' }}>{t('Explore More Academy')}<ArrowUpRight /></Link></Button></div><SliderRow label="Academies">{academyList.map(m => <MerchantCard key={m.id} m={m} />)}</SliderRow></section>}
    {club && <AmbassadorSport sport={club.id} />}
    {hot.length > 0 && <section className="section site-container gallery-section"><div className="section-head"><div><p className="section-label mb-4">{t('From the community')}</p><h2 className="section-heading">{t('CAUGHT IN')} <em>{t('ACTION.')}</em></h2></div><Button variant="sportOutline" asChild><Link to="/community">{t('Go to Community')}<ArrowUpRight /></Link></Button></div><div className="photo-gallery">{hot.map((p, i) => <Link key={p.id} to="/community" className={`gallery-shot shot-${i + 1}`}><img src={p.image ?? p.photos?.[0]} alt={p.text} width={1024} height={1024} loading="lazy" /></Link>)}</div></section>}
    <div className="site-container closing-band"><div><p className="section-label mb-2">{t('Keep exploring')}</p><h2 className="closing-title">{t('MORE SPORTS.')} <span className="text-primary">{t('ONE COMMUNITY.')}</span></h2></div><Button variant="sport" asChild><Link to="/sports">{t('Explore your sports')}<ArrowRight /></Link></Button></div>
  </>;
}
