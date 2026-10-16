import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Horizontal row: 4 visible on desktop, arrows, auto-slides every 3s (pauses on hover/touch). */
export function SliderRow({ children, label }: { children: ReactNode[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const step = (dir: 1 | -1) => {
    const el = ref.current; if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const w = (card?.offsetWidth ?? 280) + 16;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    if (dir === 1 && atEnd) el.scrollTo({ left: 0, behavior: 'smooth' });
    else el.scrollBy({ left: dir * w, behavior: 'smooth' });
  };
  useEffect(() => {
    if (paused || children.length <= 4) return;
    const id = setInterval(() => step(1), 3000);
    return () => clearInterval(id);
  }, [paused, children.length]);
  return <div className="slider-row" aria-label={label} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onTouchStart={() => setPaused(true)}>
    <button type="button" className="slider-arrow is-prev" aria-label="Previous" onClick={() => step(-1)}><ChevronLeft /></button>
    <div className="slider-track" ref={ref}>{children}</div>
    <button type="button" className="slider-arrow is-next" aria-label="Next" onClick={() => step(1)}><ChevronRight /></button>
  </div>;
}
