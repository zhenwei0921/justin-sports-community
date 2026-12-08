import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { PhotoViewer } from '@/components/photo-viewer';
import { homeSlides, sportSlides, otherSlides, type Slide } from '@/components/ambassador';
import { useLang } from '@/lib/i18n';
import { useCommunity } from '@/lib/members';
import { loadProfileAlbum } from '@/lib/profile-album.functions';
import { LIN_YU_KEY, linYuUploads } from '@/lib/lin-yu-uploads';

export const albumGroups: { id: string; label: string; slides: Slide[] }[] = [
  { id: 'lifestyle', label: 'Lifestyle', slides: homeSlides },
  { id: 'taekwondo', label: 'Taekwondo', slides: sportSlides.taekwondo },
  { id: 'badminton', label: 'Badminton', slides: [...sportSlides.badminton] },
  { id: 'running', label: 'Running', slides: sportSlides.running },
  { id: 'fitness', label: 'Fitness', slides: sportSlides.fitness },
  { id: 'cycling', label: 'Cycling', slides: sportSlides.cycling },
  { id: 'others', label: 'Others', slides: otherSlides },
];
const dedupe = (slides: Slide[]) => Array.from(new Map(slides.map((s) => [s.src, s])).values());
const pageSizeOptions = [12, 24, 48];

/** Photos Lin Yu uploads on her own profile (posts and Details album) join Others and All here. */
function useLinYuUploads(): Slide[] {
  const { posts } = useCommunity();
  const load = useServerFn(loadProfileAlbum);
  // Same query key as the profile album editor, so an upload there refreshes this page too.
  const album = useQuery({ queryKey: ['profile-album', LIN_YU_KEY], queryFn: () => load({ data: { profileKey: LIN_YU_KEY } }) });
  return useMemo(() => linYuUploads(posts, album.data ?? []), [posts, album.data]);
}

export function LinYuAlbum() {
  const { t } = useLang();
  const uploads = useLinYuUploads();
  const groups = useMemo(() => albumGroups.map((g) => (g.id === 'others' ? { ...g, slides: dedupe([...g.slides, ...uploads]) } : g)), [uploads]);
  const all = useMemo(() => dedupe(groups.flatMap((g) => g.slides)), [groups]);
  const [tab, setTab] = useState('all');
  const [open, setOpen] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(12);
  const list = tab === 'all' ? all : groups.find((g) => g.id === tab)?.slides ?? all;
  const pageCount = Math.max(1, Math.ceil(list.length / perPage));
  const current = Math.min(page, pageCount);
  const visible = list.slice((current - 1) * perPage, current * perPage);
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
      <PhotoViewer photos={list} index={open} onChange={setOpen} />
    </section>
  );
}
