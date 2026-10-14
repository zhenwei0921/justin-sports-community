import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Asterisk, ChevronDown, Heart, Menu, Users, X, Zap, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { clubs, academyAgeRange, taekwondoTenets, type ClubId } from '@/lib/clubs';
import logo from '@/assets/justin-logo.jpg.asset.json';
import { programmePhotos, communityPhotos } from '@/lib/programme-photos';
import { AmbassadorSport } from '@/components/ambassador';
import { EnlargablePhoto } from '@/components/photo-viewer';
import { useLang, LangToggle } from '@/lib/i18n';

export function Brand() {
  return <Link to="/" className="wordmark" aria-label="JustIn Sports home"><img src={logo.url} alt="JustIn Sports" width={168} height={72} className="h-12 w-32 object-contain" /></Link>;
}
export function Header() {
  const [open, setOpen] = useState(false);
  const [sportsOpen, setSportsOpen] = useState(false);
  const { t } = useLang();
  return <header className="site-header">
    <div className="site-container header-inner">
      <Brand />
      <nav className="desktop-nav" aria-label="Main navigation">
        <Link to="/" activeOptions={{ exact: true }}>{t('Home')}</Link>
        <div className={`nav-dropdown${sportsOpen ? ' is-open' : ''}`}>
          <button type="button" aria-expanded={sportsOpen} aria-haspopup="true" onClick={() => setSportsOpen(v => !v)}>{t('Sports')}<ChevronDown size={14} /></button>
          <div className="nav-dropdown-menu" role="menu">
            {clubs.map(c => <Link key={c.id} to={c.path} role="menuitem" onClick={() => setSportsOpen(false)}>{t(c.name)}</Link>)}
          </div>
        </div>
        <Link to="/community">{t('Community')}</Link>
      </nav>
      <LangToggle />
      <Button variant="sport" asChild className="header-join"><Link to="/" hash="clubs">{t('Find your community')} <ArrowUpRight /></Link></Button>
      <Button variant="ghost" size="icon" className="menu-toggle" aria-label={open ? t('Close menu') : t('Open menu')} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</Button>
    </div>
    {open && <nav className="mobile-nav" aria-label="Mobile navigation">
      <Link to="/" onClick={() => setOpen(false)}>{t('Home')}</Link>
      <button type="button" className="mobile-nav-group" aria-expanded={sportsOpen} onClick={() => setSportsOpen(v => !v)}>{t('Sports')}<ChevronDown size={16} /></button>
      {sportsOpen && <div className="mobile-nav-sub">{clubs.map(c => <Link key={c.id} to={c.path} onClick={() => setOpen(false)}>{t(c.name)}</Link>)}</div>}
      <Link to="/community" onClick={() => setOpen(false)}>{t('Community')}</Link>
    </nav>}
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
export function ClubPage({ id }: { id: ClubId }) {
  const { t } = useLang();
 const club = clubs.find(c => c.id === id);
  if (!club) return null;
 return <><section className="hero club-hero"><img src={club.image} alt={`${club.fullName} training`} width={1536} height={1024} className="hero-image" /><div className="site-container hero-content"><p className="eyebrow"><span className="eyebrow-dot" />{t(club.eyebrow)}</p><h1 className="hero-title">{id === 'taekwondo' ? <>KHEOW BIN<br /><em>TAEKWONDO</em><br />ACADEMY.</> : <>{club.title.split('\n')[0]}<br /><em>{club.title.split('\n')[1]}</em></>}</h1><p className="hero-description">{t(club.description)}</p><div className="hero-actions"><Button variant="sport" asChild><a href="#training">{id === 'taekwondo' ? t('Explore our training') : t('Discover the club')}<ArrowDown /></a></Button><Button variant="sportOutline" asChild><Link to="/" hash="clubs">{t('All communities')}<ArrowUpRight /></Link></Button></div></div><div className="site-container hero-bottom"><span>{t(club.fullName)}</span><span>{t('ONE COMMUNITY. SHARED ENERGY.')}</span></div></section><MovementStrip variant={id === 'taekwondo' ? 'taekwondo' : undefined} /><section id="training" className="section site-container"><div className="section-head"><div><p className="section-label mb-4">{id === 'taekwondo' ? t('Our training programmes') : t('What brings us together')}</p><h2 className="section-heading">{id === 'taekwondo' ? <>{t('START SMALL.')} <em>{t('GROW STRONG.')}</em></> : <>{t('YOUR SPORT.')} <em>{t('YOUR PEOPLE.')}</em></>}</h2>{id === 'taekwondo' && <span className="academy-badge">{t('CHILDREN & TEENAGERS · AGES 5–18')}</span>}</div><p className="section-intro">{id === 'taekwondo' ? t('Building discipline, confidence and a love of movement through Taekwondo.') : t('A shared passion is just the start. Show up for the sport and find a community to call your own.')}</p></div><div className="program-grid">{club.programs.map((p, i) => <article key={p.name} className="program-item"><EnlargablePhoto photos={club.programs.map((p, i) => ({ src: programmePhotos[id][i], caption: `${club.name} ${p.name.toLowerCase()} training` }))} className="program-photo" src={programmePhotos[id][i]} alt={`${club.name} ${p.name.toLowerCase()} training`} width={768} height={512} loading="lazy" /><span className="section-label">0{i + 1}</span><h3>{t(p.name)}</h3><p>{t(p.description)}</p></article>)}</div></section><AmbassadorSport sport={id} /><section className="section site-container gallery-section"><div className="section-head"><div><p className="section-label mb-4">{t('From the community')}</p><h2 className="section-heading">{t('CAUGHT IN')} <em>{t('ACTION.')}</em></h2></div><p className="section-intro">{t('Real training, real people. A glimpse of what it looks like to show up and move with us.')}</p></div><div className="photo-gallery">{club.gallery.map((g, i) => <figure key={i} className={`gallery-shot shot-${i + 1}`}><EnlargablePhoto photos={club.gallery.map(src => ({ src, caption: `${club.name} community in action` }))} src={g} alt={`${club.name} community in action`} width={1024} height={1024} loading="lazy" /></figure>)}</div></section>{id === 'taekwondo' && <div className="site-container closing-band"><div><p className="section-label mb-2">{t('The spirit behind the sport')}</p><h2 className="closing-title">{t('THE FIVE')} <span className="text-primary">{t('TENETS.')}</span></h2><p className="tenet-index">{taekwondoTenets.map(t2 => <span className="tenet-index-item" key={t2.en}><em>·</em>{t(t2.en)}</span>)}</p></div><Button variant="sport" asChild><Link to="/taekwondo/tenets">{t('Read the five tenets')}<ArrowRight /></Link></Button></div>}<div className="site-container closing-band"><div><p className="section-label mb-2">{t('Keep exploring')}</p><h2 className="closing-title">{t('FIVE SPORTS.')} <span className="text-primary">{t('ONE COMMUNITY.')}</span></h2></div><Button variant="sport" asChild><Link to="/" hash="clubs">{t('Find your next sport')}<ArrowRight /></Link></Button></div></>;
}
