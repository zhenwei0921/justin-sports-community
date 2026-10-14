import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/lib/i18n';

type Photo = { src: string; caption: string };

// Enlarged photos deliberately have no autoplay timer.
export function PhotoViewer({ photos, index, onChange }: {
  photos: Photo[];
  index: number | null;
  onChange: (index: number | null) => void;
}) {
  const { lang, t } = useLang();
  const photo = index === null ? undefined : photos[index];
  const touch = useRef<{ x: number; y: number } | null>(null);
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
      <Dialog.Overlay className="fixed inset-0 z-[70] bg-background/95" />
      <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[71] flex items-center justify-center p-12 outline-none pointer-events-none">
        <Dialog.Title className="sr-only">{photo ? t(photo.caption) : ''}</Dialog.Title>
        {photo && <img src={photo.src} alt={t(photo.caption)} draggable={false}
          onTouchStart={(e) => { const p = e.touches[0]; touch.current = e.touches.length === 1 && p ? { x: p.clientX, y: p.clientY } : null; }}
          onTouchEnd={(e) => {
            const start = touch.current;
            touch.current = null;
            const end = e.changedTouches[0];
            if (!start || !end) return;
            const dx = end.clientX - start.x;
            if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(end.clientY - start.y)) move(dx < 0 ? 1 : -1);
          }}
          onTouchCancel={() => { touch.current = null; }}
          className="pointer-events-auto touch-pan-y max-h-[calc(100dvh-6rem)] max-w-full object-contain" />}
        <Dialog.Close asChild><Button variant="ghost" size="icon" className="pointer-events-auto absolute right-3 top-3" aria-label={lang === 'zh' ? '关闭' : 'Close'}><X /></Button></Dialog.Close>
        {photos.length > 1 && <>
          <Button variant="ghost" size="icon" className="pointer-events-auto absolute left-1 top-1/2" aria-label={lang === 'zh' ? '上一张照片' : 'Previous photo'} onClick={() => move(-1)}><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" className="pointer-events-auto absolute right-1 top-1/2" aria-label={lang === 'zh' ? '下一张照片' : 'Next photo'} onClick={() => move(1)}><ChevronRight /></Button>
        </>}
        <p className="absolute bottom-3 left-0 right-0 text-center text-sm text-muted-foreground">{index === null ? '' : `${index + 1} / ${photos.length}`} · {photo && t(photo.caption)}</p>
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
