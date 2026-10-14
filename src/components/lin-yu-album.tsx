import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { homeSlides, sportSlides, otherSlides, type Slide } from '@/components/ambassador';

const groups: { id: string; label: string; slides: Slide[] }[] = [
  { id: 'lifestyle', label: 'Lifestyle', slides: homeSlides },
  { id: 'taekwondo', label: 'Taekwondo', slides: sportSlides.taekwondo },
  { id: 'badminton', label: 'Badminton', slides: [...sportSlides.badminton] },
  { id: 'running', label: 'Running', slides: sportSlides.running },
  { id: 'fitness', label: 'Fitness', slides: sportSlides.fitness },
  { id: 'others', label: 'Others', slides: otherSlides },
];
const all = Array.from(
  new Map(groups.flatMap((g) => g.slides).map((s) => [s.src, s])).values(),
);

export function LinYuAlbum() {
  const [tab, setTab] = useState('all');
  const [open, setOpen] = useState<number | null>(null);
  const list = tab === 'all' ? all : groups.find((g) => g.id === tab)!.slides;
  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen((o) => (o! + 1) % list.length);
      if (e.key === 'ArrowLeft') setOpen((o) => (o! - 1 + list.length) % list.length);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, list.length]);
  return (
    <section className="section site-container">
      <p className="section-label mb-4">Official Album</p>
      <h1 className="section-heading">LIN YU. <em>林雨</em></h1>
      <p className="amb-role">BRAND AMBASSADOR · {all.length} PHOTOS</p>
      <div className="album-tabs" role="tablist">
        {[{ id: 'all', label: 'All' }, ...groups].map((g) => (
          <button key={g.id} type="button" role="tab" aria-selected={tab === g.id} className={tab === g.id ? 'is-active' : ''} onClick={() => setTab(g.id)}>{g.label}</button>
        ))}
      </div>
      <div className="album-grid">
        {list.map((s, i) => (
          <button key={s.src} type="button" onClick={() => setOpen(i)} aria-label={`Open ${s.caption}`}>
            <img src={s.src} alt={`Lin Yu — ${s.caption}`} loading="lazy" />
            <span>{s.caption}</span>
          </button>
        ))}
      </div>
      {open !== null && list[open] && (
        <div className="album-lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <img src={list[open]!.src} alt={`Lin Yu — ${list[open]!.caption}`} onClick={(e) => e.stopPropagation()} />
          <button type="button" aria-label="Close" style={{ top: 16, right: 16 }} onClick={() => setOpen(null)}><X /></button>
          <button type="button" aria-label="Previous" style={{ left: 8 }} onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + list.length) % list.length); }}><ChevronLeft size={32} /></button>
          <button type="button" aria-label="Next" style={{ right: 8 }} onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % list.length); }}><ChevronRight size={32} /></button>
        </div>
      )}
    </section>
  );
}
