import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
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
import backhand from '@/assets/lin-yu-bad-backhand.jpg';
import idol1 from '@/assets/lin-yu-bad-idol.jpg';
import idol2 from '@/assets/lin-yu-bad-idol-2.jpg';

type Slide = { src: string; caption: string };

const homeSlides: Slide[] = [
  { src: home1, caption: 'Signature look' },
  { src: home2, caption: 'Focused & free' },
  { src: home3, caption: 'Off-duty energy' },
  { src: home4, caption: 'Always ready' },
];
const sportSlides: Record<'taekwondo' | 'badminton', Slide[]> = {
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
  ],
  badminton: [
    { src: smash, caption: 'Jump smash' },
    { src: lunge, caption: 'Net-front rescue' },
    { src: backhand, caption: 'Backhand clear' },
    { src: idol1, caption: 'Courtside' },
    { src: idol2, caption: 'Between games' },
  ],
};

function Carousel({ slides, label }: { slides: Slide[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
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
  return (
    <div className="amb-carousel" aria-roledescription="carousel" aria-label={label}>
      <div ref={ref} className="amb-track">
        {slides.map((s, i) => (
          <figure key={s.src} className="amb-slide" aria-label={`${i + 1} of ${slides.length}`}>
            <img src={s.src} alt={`Lin Yu — ${s.caption}`} width={928} height={1152} loading="lazy" />
            <figcaption><span>{String(i + 1).padStart(2, '0')}</span>{s.caption}</figcaption>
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
    </div>
  );
}

export function AmbassadorHome() {
  return (
    <section className="section site-container amb-section">
      <div className="amb-copy">
        <p className="section-label mb-4">Our Star</p>
        <h2 className="section-heading">LIN YU. <em>林雨</em></h2>
        <p className="amb-role">BRAND AMBASSADOR</p>
        <blockquote className="amb-quote">"Movement is not defined by one court or one arena. It is the mindset to keep pushing forward, to inspire every player to find their greatness."</blockquote>
      </div>
      <Carousel slides={homeSlides} label="Lin Yu brand ambassador photos" />
    </section>
  );
}

export function AmbassadorSport({ sport }: { sport: 'taekwondo' | 'badminton' }) {
  const copy = sport === 'taekwondo'
    ? 'Discipline, power and grace. Lin Yu carries the spirit of the dojang into everything she does.'
    : 'Explosive smashes, fearless defence and a smile between rallies. This is how Lin Yu plays.';
  return (
    <section className="section site-container amb-section">
      <div className="amb-copy">
        <p className="section-label mb-4">Our Star</p>
        <h2 className="section-heading">LIN YU. <em>林雨</em></h2>
        <p className="amb-role">BRAND AMBASSADOR</p>
        <p className="section-intro">{copy}</p>
      </div>
      <Carousel slides={sportSlides[sport]} label={`Lin Yu ${sport} photos`} />
    </section>
  );
}
