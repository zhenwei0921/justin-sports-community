import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, Download, Ellipsis, Share2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/lib/i18n';

type Photo = { src: string; caption: string; author?: string; avatar?: string; date?: string; video?: boolean };
type Zoom = { src: string; x: number; y: number };

async function photoFile(src: string) {
  const blob = await (await fetch(src)).blob();
  return new File([blob], `justin-sports-${Date.now()}.${blob.type.split('/')[1]?.split('+')[0] || 'jpg'}`, { type: blob.type || 'image/jpeg' });
}

// Enlarged photos deliberately have no autoplay timer.
export function PhotoViewer({ photos, index, onChange, onEdit }: {
  photos: Photo[];
  index: number | null;
  onChange: (index: number | null) => void;
  onEdit?: () => void;
}) {
  const { lang, t } = useLang();
  const photo = index === null ? undefined : photos[index];
  const touch = useRef<{ x: number; y: number } | null>(null);
  const lastTap = useRef(0);
  const [zoom, setZoom] = useState<Zoom | null>(null);
  const [note, setNote] = useState('');
  const zoomed = !!photo && zoom?.src === photo.src;
  const zh = lang === 'zh';
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const save = (src: string) => photoFile(src).then(file => { const url = URL.createObjectURL(file); const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); setNote(zh ? '已保存' : 'Saved'); }, () => { window.open(src, '_blank', 'noopener'); });
  const share = (src: string, caption: string) => photoFile(src).then(file => navigator.share(navigator.canShare?.({ files: [file] }) ? { files: [file], title: caption } : { title: caption, text: caption })).catch((e: unknown) => { if (!(e instanceof DOMException && e.name === 'AbortError')) setNote(zh ? '无法分享这张照片' : 'This photo could not be shared'); });
  const move = (delta: number) => {
    if (index !== null && photos.length) onChange((index + delta + photos.length) % photos.length);
  };
  useEffect(() => {
    if (index === null) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        onChange((index + (event.key === 'ArrowRight' ? 1 : -1) + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [index, photos.length, onChange]);
  return <Dialog.Root open={Boolean(photo)} onOpenChange={(open) => { if (!open) onChange(null); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/95" />
      <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[71] flex items-center justify-center overflow-hidden px-2 py-16 text-white outline-none pointer-events-none sm:p-12">
        <Dialog.Title className="sr-only">{photo ? t(photo.caption) : ''}</Dialog.Title>
        {photo?.video && <video key={photo.src} src={photo.src} controls autoPlay playsInline
          onTouchStart={(e) => { const p = e.touches[0]; const box = e.currentTarget.getBoundingClientRect(); touch.current = e.touches.length === 1 && p && p.clientY < box.bottom - 64 ? { x: p.clientX, y: p.clientY } : null; }}
          onTouchEnd={(e) => { const start = touch.current; touch.current = null; const end = e.changedTouches[0]; if (!start || !end) return; const dx = end.clientX - start.x, dy = end.clientY - start.y; if (Math.abs(dx) >= 70 && Math.abs(dx) > Math.abs(dy) * 1.5) { setNote(''); move(dx < 0 ? 1 : -1); } }}
          className="pointer-events-auto max-h-[calc(100dvh-9rem)] max-w-full select-none object-contain" />}
        {photo && !photo.video && <img key={photo.src} src={photo.src} alt={t(photo.caption)} draggable={false}
          style={zoomed && zoom ? { transform: 'scale(2.4)', transformOrigin: `${zoom.x}% ${zoom.y}%`, cursor: 'zoom-out' } : { cursor: 'zoom-in' }}
          onClick={(e) => {
            const at = Date.now();
            if (at - lastTap.current > 320) { lastTap.current = at; return; }
            lastTap.current = 0;
            const box = e.currentTarget.getBoundingClientRect();
            setZoom(zoomed ? null : { src: photo.src, x: box.width ? ((e.clientX - box.left) / box.width) * 100 : 50, y: box.height ? ((e.clientY - box.top) / box.height) * 100 : 50 });
          }}
          onTouchStart={(e) => { const p = e.touches[0]; touch.current = e.touches.length === 1 && p ? { x: p.clientX, y: p.clientY } : null; }}
          onTouchEnd={(e) => {
            const start = touch.current;
            touch.current = null;
            const end = e.changedTouches[0];
            if (!start || !end || zoomed) return;
            const dx = end.clientX - start.x, dy = end.clientY - start.y;
            if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy)) { setNote(''); move(dx < 0 ? 1 : -1); }
            else if (dy >= 90 && dy > Math.abs(dx) * 1.5) onChange(null);
          }}
          onTouchCancel={() => { touch.current = null; }}
          className="pointer-events-auto touch-none select-none max-h-[calc(100dvh-9rem)] max-w-full object-contain transition-transform duration-200" />}
        <Dialog.Close asChild><Button variant="ghost" size="icon" className="pointer-events-auto absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))]" aria-label={lang === 'zh' ? '关闭' : 'Close'}><X /></Button></Dialog.Close>
        {photos.length > 1 && <>
          <Button variant="ghost" size="icon" className="pointer-events-auto absolute left-1 top-1/2 max-sm:opacity-60" aria-label={lang === 'zh' ? '上一张照片' : 'Previous photo'} onClick={() => move(-1)}><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" className="pointer-events-auto absolute right-1 top-1/2 max-sm:opacity-60" aria-label={lang === 'zh' ? '下一张照片' : 'Next photo'} onClick={() => move(1)}><ChevronRight /></Button>
        </>}
        {photo && <div className="pointer-events-auto absolute inset-x-0 bottom-0 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 bg-linear-to-t from-black/80 to-transparent px-4 pt-8 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <div className="flex min-w-0 items-center gap-2">
            {photo.avatar && <span className="size-8 shrink-0 rounded-full bg-cover bg-center" style={{ backgroundImage: `url("${photo.avatar}")` }} aria-hidden />}
            <p className="min-w-0 text-sm"><span className="block truncate font-semibold">{photo.author ?? t(photo.caption)}</span>
              <span className="block truncate text-xs text-white/70">{index === null ? '' : `${index + 1} / ${photos.length}`}{photo.author ? ` · ${t(photo.caption)}` : ''}{photo.date ? ` · ${new Date(photo.date).toLocaleDateString(zh ? 'zh-CN' : 'en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}{note ? ` · ${note}` : ''}</span></p>
          </div>
          <div className="flex shrink-0 gap-1">
            <Button variant="ghost" size="icon" aria-label={zh ? '保存图片' : 'Save photo'} onClick={() => { void save(photo.src); }}><Download /></Button>
            {onEdit && <Button variant="ghost" size="icon" aria-label={zh ? '照片设置' : 'Photo settings'} onClick={onEdit}><Ellipsis /></Button>}
            {canShare && <Button variant="ghost" size="icon" aria-label={zh ? '分享图片' : 'Share photo'} onClick={() => { void share(photo.src, t(photo.caption)); }}><Share2 /></Button>}
          </div>
        </div>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

export function EnlargablePhoto({ photos, ...props }: ImgHTMLAttributes<HTMLImageElement> & { photos?: { src: string | undefined; caption: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const { lang } = useLang();
  if (typeof props.src !== 'string') return <img {...props} />;
  const list = photos?.flatMap(photo => photo.src ? [{ src: photo.src, caption: photo.caption }] : []) ?? [{ src: props.src, caption: props.alt ?? '' }];
  return <>
    <Button variant="ghost" className={`block w-full rounded-none p-0 overflow-hidden ${props.className ? 'h-auto' : 'h-full'}`} aria-label={`${lang === 'zh' ? '放大' : 'Open'} ${props.alt ?? ''}`} onClick={() => setOpen(Math.max(0, list.findIndex(p => p.src === props.src)))}><img {...props} /></Button>
    <PhotoViewer photos={list} index={open} onChange={setOpen} />
  </>;
}
