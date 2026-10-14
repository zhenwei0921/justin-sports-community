import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AmbassadorHome } from '@/components/ambassador';
import { ClubGrid, CommunitySection, MovementStrip } from '@/components/sports-site';
import { clubs } from '@/lib/clubs';
import { useLang } from '@/lib/i18n';
import running from '@/assets/running.jpg';
import linYu from '@/assets/lin-yu-home-1.jpg';
import heroVideo from '@/assets/lin-yu-hero-video.mp4.asset.json';
import { useEffect, useState } from 'react';

export const Route = createFileRoute('/')({
 head: () => ({ meta: [
  { title: 'JustIn Sports | Move Together. Find Your People.' },
  { name: 'description', content: 'Find your community with JustIn Sports. Explore Taekwondo, Running, Badminton, Fitness and Cycling, and grow stronger together.' },
  { property: 'og:title', content: 'JustIn Sports | Five Sports. One Community.' },
  { property: 'og:description', content: 'Move, connect and grow with our Taekwondo academy and Running, Badminton, Fitness and Cycling communities.' },
  { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
 ] }), component: Index,
});
function Index() {
 const { t } = useLang();
 const [slide, setSlide] = useState(0);
 const [paused, setPaused] = useState(false);
 const [touchX, setTouchX] = useState<number | null>(null);
 useEffect(() => { if (paused) return; const id = setInterval(() => setSlide(s => (s + 1) % 2), 7000); return () => clearInterval(id); }, [paused]);
 return <><div className="hero-slider" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onTouchStart={e => setTouchX(e.touches[0]?.clientX ?? null)} onTouchEnd={e => { if (touchX !== null && Math.abs((e.changedTouches[0]?.clientX ?? touchX) - touchX) > 40) setSlide(s => (s + 1) % 2); setTouchX(null); }}><div className="hero-track" style={{ transform: `translateX(-${slide * 100}%)` }}><section className="hero" aria-hidden={slide !== 0}><img src={running} alt="A group of runners sharing the road together" width={1536} height={1024} className="hero-image" fetchPriority="high" /><div className="site-container hero-content"><p className="eyebrow"><span className="eyebrow-dot" />{t('JUSTIN SPORTS · YOUR SPORT. YOUR PEOPLE.')}</p><h1 className="hero-title">MOVE.<br />CONNECT.<br /><em>BELONG.</em></h1><p className="hero-description">{t('More than training. More than a club.')}<br />{t('A community that moves with you.')}</p><div className="hero-actions"><Button variant="sport" asChild><a href="#clubs">{t('Find your community')}<ArrowUpRight /></a></Button><Button variant="sportOutline" asChild><Link to="/taekwondo">{t('Explore the academy')}<ArrowUpRight /></Link></Button></div></div><div className="site-container hero-bottom"><div className="hero-bottom-label"><div className="avatar-stack" aria-hidden="true">{clubs.slice(0, 3).map(c => <img key={c.id} src={c.image} alt="" width={29} height={29} />)}</div><span>{t('Different sports. One shared spirit.')}</span></div><span className="flex items-center gap-2">{t('KEEP MOVING')} <ArrowDown size={13} /></span></div></section><section className="hero hero-ambassador" aria-hidden={slide !== 1}><video className="hero-image" src={heroVideo.url} poster={linYu} autoPlay muted loop playsInline preload="metadata" aria-label="Lin Yu, JustIn Sports brand ambassador" /><div className="site-container hero-content"><p className="eyebrow"><span className="eyebrow-dot" />{t('OUR STAR · BRAND AMBASSADOR')}</p><h2 className="hero-title">{t('KEEP PUSHING.')}<br /><em>{t('FIND YOUR GREATNESS.')}</em></h2><p className="hero-description">{t('“Movement is not defined by one court or one arena. It is the mindset to keep pushing forward.”')}</p><div className="hero-actions"><Button variant="sport" asChild><Link to="/lin-yu">{t('Meet Lin Yu')}<ArrowUpRight /></Link></Button></div></div><div className="site-container hero-bottom"><span>LIN YU · 林雨</span><span>{t('BRAND AMBASSADOR')}</span></div></section></div><div className="hero-dots">{[0, 1].map(i => <button key={i} type="button" aria-label={`Slide ${i + 1}`} aria-current={slide === i} className={slide === i ? 'is-active' : ''} onClick={() => setSlide(i)}><span>0{i + 1}</span></button>)}</div></div><MovementStrip /><section className="site-container section" id="clubs"><div className="section-head"><div><p className="section-label mb-4">{t('Find your community')}</p><h2 className="section-heading">{t('FIVE SPORTS.')} <em>{t('ONE FAMILY.')}</em></h2></div><p className="section-intro">{t("Whatever moves you, there's a place for you here.")}<br />{t("Find your sport. Meet your people. Let's go.")}</p></div><ClubGrid /></section><AmbassadorHome /><CommunitySection /><div className="site-container closing-band"><div><p className="section-label mb-2">{t('It starts with showing up')}</p><h2 className="closing-title">{t('YOUR NEXT CHAPTER')} <span className="text-primary">{t('STARTS HERE.')}</span></h2></div><Button variant="sport" asChild><a href="#clubs">{t("Let's move together")}<ArrowUpRight /></a></Button></div></>;
}
