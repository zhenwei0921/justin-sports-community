import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { homeSlides, sportSlides, otherSlides, type Slide } from '@/components/ambassador';
import { useLang } from '@/lib/i18n';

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
const pageSizeOptions = [12, 24, 48];

export function LinYuAlbum() {
  const { t } = useLang();
  const [tab, setTab] = useState('all');
  const [open, setOpen] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(12);
  const list = tab === 'all' ? all : groups.find((g) => g.id === tab)!.slides;
  const pageCount = Math.max(1, Math.ceil(list.length / perPage));
  const current = Math.min(page, pageCount);
  const visible = list.slice((current - 1) * perPage, current * perPage);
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
  const goPage = (p: number) => {
    setPage(Math.min(pageCount, Math.max(1, p)));
  };
  return (
    <section className="section site-container">
      <p className="section-label mb-4">{t('Official Album')}</p>
      <h1 className="section-heading">LIN YU. <em>林雨</em></h1>
      <p className="amb-role">{t('BRAND AMBASSADOR')} · {all.length} {t('PHOTOS')}</p>
      <div className="album-tabs" role="tablist">
        {[{ id: 'all', label: 'All' }, ...groups].map((g) => (
          <button key={g.id} type="button" role="tab" aria-selected={tab === g.id} className={tab === g.id ? 'is-active' : ''} onClick={() => { setTab(g.id); setPage(1); }}>{t(g.label)}</button>
        ))}
      </div>
      <div className="album-toolbar">
        <label className="album-perpage">
          {t('Photos per page')}
          <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }} aria-label={t('Photos per page')}>
            {pageSizeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <div className="album-pager">
          <button type="button" aria-label={t('Previous page')} disabled={current <= 1} onClick={() => goPage(current - 1)}><ChevronLeft /></button>
          <span>{current} / {pageCount}</span>
          <button type="button" aria-label={t('Next page')} disabled={current >= pageCount} onClick={() => goPage(current + 1)}><ChevronRight /></button>
        </div>
      </div>
      <div className="album-grid">
        {visible.map((s, i) => (
          <button key={s.src} type="button" onClick={() => setOpen((current - 1) * perPage + i)} aria-label={`Open ${s.caption}`}>
            <img src={s.src} alt={`Lin Yu — ${s.caption}`} loading="lazy" />
            <span>{t(s.caption)}</span>
          </button>
        ))}
      </div>
      {pageCount > 1 && (
        <div className="album-pager album-pager-bottom">
          <button type="button" aria-label={t('Previous page')} disabled={current <= 1} onClick={() => goPage(current - 1)}><ChevronLeft /></button>
          {Array.from({ length: pageCount }, (_, i) => (
            <button key={i} type="button" className={current === i + 1 ? 'is-active' : ''} aria-label={`${t('Page')} ${i + 1}`} aria-current={current === i + 1} onClick={() => goPage(i + 1)}>{i + 1}</button>
          ))}
          <button type="button" aria-label={t('Next page')} disabled={current >= pageCount} onClick={() => goPage(current + 1)}><ChevronRight /></button>
        </div>
      )}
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
