import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useLang } from '@/lib/i18n';
import { PhotoViewer } from '@/components/photo-viewer';
import { Button } from '@/components/ui/button';
import home5 from '@/assets/lin-yu-home-5.jpg';
import home6 from '@/assets/lin-yu-home-6.jpg';
import home7 from '@/assets/lin-yu-home-7.jpg';
import home8 from '@/assets/lin-yu-home-8.jpg';
import home1 from '@/assets/lin-yu-home-1.jpg';
import home2 from '@/assets/lin-yu-home-2.jpg';
import home3 from '@/assets/lin-yu-home-3.jpg';
import home4 from '@/assets/lin-yu-home-4.jpg';
import tkd1 from '@/assets/lin-yu-tkd-1.jpg';
import tkd2 from '@/assets/lin-yu-tkd-2.jpg';
import tkd3 from '@/assets/lin-yu-tkd-3.jpg';
import tkd4 from '@/assets/lin-yu-tkd-4.jpg';
import tkd5 from '@/assets/lin-yu-tkd-5.jpg';
import tkd6 from '@/assets/lin-yu-tkd-6.jpg';
import tkd7 from '@/assets/lin-yu-tkd-7.jpg';
import tkd8 from '@/assets/lin-yu-tkd-8.jpg';
import tkd9 from '@/assets/lin-yu-tkd-9.jpg';
import smash from '@/assets/lin-yu-smash.jpg';
import lunge from '@/assets/lin-yu-lunge.jpg';
import airsmash from '@/assets/lin-yu-bad-air.jpg';
import idol1 from '@/assets/lin-yu-bad-idol.jpg';
import idol2 from '@/assets/lin-yu-bad-idol-2.jpg';
import backhand from '@/assets/lin-yu-bad-backhand.jpg';
import tkdR1 from '@/assets/lin-yu-tkd-r1.jpg';
import tkdR2 from '@/assets/lin-yu-tkd-r2.jpg';
import tkdR3 from '@/assets/lin-yu-tkd-r3.jpg';
import tkdR4 from '@/assets/lin-yu-tkd-r4.jpg';
import tkdR5a from '@/assets/lin-yu-tkd-r5.png.asset.json';
import tkdR6a from '@/assets/lin-yu-tkd-r6.png.asset.json';
import tkdR7a from '@/assets/lin-yu-tkd-r7.png.asset.json';
import tkdR8a from '@/assets/lin-yu-tkd-r8.jpg.asset.json';
import run1 from '@/assets/lin-yu-run-1.jpg';
import run2 from '@/assets/lin-yu-run-2.jpg';
import run3 from '@/assets/lin-yu-run-3.jpg';
import run4 from '@/assets/lin-yu-run-4.jpg';
import run5 from '@/assets/lin-yu-run-5.jpg';
import fit1 from '@/assets/lin-yu-fit-1.jpg';
import fit2 from '@/assets/lin-yu-fit-2.jpg';
import fit3 from '@/assets/lin-yu-fit-3.jpg';
import fit4 from '@/assets/lin-yu-fit-4.jpg';
import fit5 from '@/assets/lin-yu-fit-5.jpg';
import fit6 from '@/assets/lin-yu-fit-6.jpg';
import fit7 from '@/assets/lin-yu-fit-7.jpg';
import fit7b from '@/assets/lin-yu-fit-7b.png.asset.json';
import fit8 from '@/assets/lin-yu-fit-8.jpg';
import fit9 from '@/assets/lin-yu-fit-9.jpg';
import fit10 from '@/assets/lin-yu-fit-10.jpg';
import fit11 from '@/assets/lin-yu-fit-11.jpg';
import fit11b from '@/assets/lin-yu-fit-11b.jpg';
import pinkTaekwondo from '@/assets/lin-yu-pink-taekwondo.jpg';
import pinkKickWhite from '@/assets/lin-yu-pink-taekwondo-kick.jpg';
import pinkKick from '@/assets/lin-yu-pink-taekwondo-kick-pink.jpg';
import pinkBadminton from '@/assets/lin-yu-pink-badminton.jpg';
import pinkRunning from '@/assets/lin-yu-pink-running.jpg';
import pinkFitness from '@/assets/lin-yu-pink-fitness.jpg';
import cycling1 from '@/assets/lin-yu-cycling-1.jpg';
import cycling2 from '@/assets/lin-yu-cycling-2.jpg';
import type { ClubId } from '@/lib/clubs';

export type Slide = { src: string; caption: string };

export const homeSlides: Slide[] = [
  { src: home1, caption: 'Signature look' },
  { src: home2, caption: 'Focused & free' },
  { src: home3, caption: 'Off-duty energy' },
  { src: home4, caption: 'Always ready' },
  { src: home7, caption: 'Pink rally' },
];
export const sportSlides: Record<ClubId, Slide[]> = {
  cycling: [
    { src: cycling1, caption: 'Lakeside pink ride' },
    { src: cycling2, caption: 'Blue jersey spin' },
  ],
  taekwondo: [
    { src: tkd1, caption: 'Poomsae stance' },
    { src: tkd2, caption: 'High side kick' },
    { src: tkd3, caption: 'Sparring guard' },
    { src: tkd4, caption: 'Dobok, draped' },
    { src: tkd5, caption: 'Black belt style' },
    { src: tkd6, caption: 'Open dobok' },
    { src: tkd8, caption: 'Night court' },
    { src: tkd7, caption: 'Vertical kick' },
    { src: tkd9, caption: 'White skirt split' },
    { src: pinkKick, caption: 'Pink fashion kick' },
  ],
  badminton: [
    { src: smash, caption: 'Jump smash' },
    { src: lunge, caption: 'Net-front rescue' },
    { src: airsmash, caption: 'Airborne smash' },
    { src: idol1, caption: 'Courtside' },
    { src: idol2, caption: 'Between games' },
    { src: home5, caption: 'Bench break' },
    { src: home6, caption: 'Courtside glance' },
    { src: home8, caption: 'Gallery view' },
    { src: home7, caption: 'Pink rally' },
    { src: pinkBadminton, caption: 'Pink forehand' },
  ],
  running: [
    { src: run1, caption: 'Riverside run' },
    { src: run2, caption: 'Track start' },
    { src: run3, caption: 'Morning stretch' },
    { src: run5, caption: 'Skirt run' },
    { src: pinkRunning, caption: 'Pink track run' },
  ],
  fitness: [
    { src: fit1, caption: 'Heavy squat' },
    { src: fit2, caption: 'Dumbbell work' },
    { src: fit3, caption: 'Battle ropes' },
    { src: fit4, caption: 'Cool down' },
    { src: fit6, caption: 'Overhead press' },
    { src: fit8, caption: 'Bench row' },
    { src: fit11, caption: 'Deadlift' },
    { src: pinkFitness, caption: 'Pink dumbbell curls' },
  ],
};

// Flawed / outtake photos — shown only in the album's "Others" tab.
export const otherSlides: Slide[] = [
  { src: backhand, caption: 'Backhand clear' },
  { src: tkdR1, caption: 'Dobok, draped (draft)' },
  { src: tkdR2, caption: 'Night field (draft)' },
  { src: tkdR3, caption: 'Courtside dobok (draft)' },
  { src: tkdR4, caption: 'Dojang guard (draft)' },
  { src: (tkdR5a as { url: string }).url, caption: 'Cropped dobok (draft)' },
  { src: (tkdR6a as { url: string }).url, caption: 'Full dobok, night field (draft)' },
  { src: (tkdR7a as { url: string }).url, caption: 'Sunset gym crop (draft)' },
  { src: (tkdR8a as { url: string }).url, caption: 'Dojang smile (draft)' },
  { src: run4, caption: 'Night city run (extra)' },
  { src: fit5, caption: 'Skirt squat (extra)' },
  { src: fit7, caption: 'Bent-over row (extra)' },
  { src: (fit7b as { url: string }).url, caption: 'Bent-over row, bench take (extra)' },
  { src: fit9, caption: 'Deadlift (draft)' },
  { src: fit10, caption: 'Deadlift, blue take (draft)' },
  { src: fit11b, caption: 'Deadlift, side glance (draft)' },
  { src: pinkTaekwondo, caption: 'Pink guard (draft)' },
  { src: pinkKickWhite, caption: 'Pink kick, white shorts (draft)' },
];

function Carousel({ slides, label }: { slides: Slide[]; label: string }) {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 1;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
      setActive(atEnd ? slides.length - 1 : Math.min(slides.length - 1, Math.round(el.scrollLeft / (w + 16))));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [slides.length]);
  const go = (i: number) => {
    const el = ref.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (el && card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft, behavior: 'smooth' });
  };
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (open !== null || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => go(active >= slides.length - 1 ? 0 : active + 1), 3000);
    return () => window.clearInterval(id);
  }, [active, paused, slides.length, open]);
  return (
    <div className="amb-carousel" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onTouchStart={() => setPaused(true)} onTouchEnd={() => window.setTimeout(() => setPaused(false), 3000)} aria-roledescription="carousel" aria-label={label}>
      <div ref={ref} className="amb-track">
        {slides.map((s, i) => (
          <figure key={s.src} className="amb-slide" aria-label={`${i + 1} of ${slides.length}`}>
            <Button variant="ghost" className="block h-auto w-full p-0 rounded-none" aria-label={`Open ${s.caption}`} onClick={() => setOpen(i)}><img src={s.src} alt={`Lin Yu — ${s.caption}`} width={928} height={1152} loading="lazy" /></Button>
            <figcaption className="pointer-events-none"><span>{String(i + 1).padStart(2, '0')}</span>{t(s.caption)}</figcaption>
          </figure>
        ))}
      </div>
      <div className="amb-controls">
        <button type="button" aria-label="Previous photo" onClick={() => go(Math.max(0, active - 1))}><ChevronLeft /></button>
        <div className="amb-dots">
          {slides.map((s, i) => <button key={s.src} type="button" aria-label={`Show photo ${i + 1}`} aria-current={i === active} className={i === active ? 'is-active' : ''} onClick={() => go(i)} />)}
        </div>
        <span className="amb-count">{String(active + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span>
        <button type="button" aria-label="Next photo" onClick={() => go(Math.min(slides.length - 1, active + 1))}><ChevronRight /></button>
      </div>
      <PhotoViewer photos={slides} index={open} onChange={setOpen} />
    </div>
  );
}

export function AmbassadorHome() {
  const { t } = useLang();
  return (
    <section className="section site-container amb-section">
      <div className="amb-copy">
        <p className="section-label mb-4">{t('Our Star')}</p>
        <h2 className="section-heading">LIN YU. <em>林雨</em></h2>
        <p className="amb-role">{t('BRAND AMBASSADOR')}</p>
        <blockquote className="amb-quote">{t('"Movement is not defined by one court or one arena. It is the mindset to keep pushing forward, to inspire every player to find their greatness."')}</blockquote>
        <div className="mt-6 flex flex-wrap gap-3"><Button variant="sport" asChild><Link to="/members/$id" params={{ id: 'lin-yu' }}>{t('Explore Lin Yu')} <ArrowRight size={18} /></Link></Button><Button variant="outline" asChild><Link to="/lin-yu">{t('View full album')} <ArrowRight size={18} /></Link></Button></div>
      </div>
      <Carousel slides={homeSlides} label="Lin Yu brand ambassador photos" />
    </section>
  );
}

export function AmbassadorSport({ sport }: { sport: ClubId }) {
  const { t } = useLang();
  const copy = {
    cycling: 'Fresh air, open roads and a smile at every turn. Lin Yu finds a new kind of freedom on two wheels.',
    taekwondo: 'Discipline, power and grace. Lin Yu carries the spirit of the dojang into everything she does.',
    badminton: 'Explosive smashes, fearless defence and a smile between rallies. This is how Lin Yu plays.',
    running: 'Every stride is a promise to herself. Lin Yu runs with joy, from sunrise riversides to the track at dusk.',
    fitness: 'Strength built rep by rep. Lin Yu trains hard, recovers well and makes every session count.',
  }[sport];
  return (
    <section className="section site-container amb-section">
      <div className="amb-copy">
        <p className="section-label mb-4">{t('Our Star')}</p>
        <h2 className="section-heading">LIN YU. <em>林雨</em></h2>
        <p className="amb-role">{t('BRAND AMBASSADOR')}</p>
        <p className="section-intro">{t(copy)}</p>
      </div>
      <Carousel slides={sportSlides[sport]} label={`Lin Yu ${sport} photos`} />
    </section>
  );
}
