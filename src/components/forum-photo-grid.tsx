import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PhotoViewer } from '@/components/photo-viewer';
import { forumPhotoLayout } from '@/lib/club-presentation';
export function ForumPhotoGrid({ photos, caption, author, avatar, date }: { photos: string[]; caption: string; author: string; avatar: string; date: string }) {
  const [index, setIndex] = useState<number | null>(null); const layout = forumPhotoLayout(photos.length);
  const items = photos.map(src => ({ src, caption, author, avatar, date }));
  return <><div className={`forum-photo-grid cols-${layout.columns}`}>
    {photos.slice(0, layout.visible).map((src, i) => <Button key={src} variant="ghost" className="forum-photo-cell" aria-label={`${caption} · ${i + 1} / ${photos.length}`} onClick={() => setIndex(i)}><img src={src} alt={`${caption} · ${i + 1}`} loading="lazy" />{i === 8 && layout.overflow > 0 && <span className="forum-photo-overflow">+{layout.overflow}</span>}</Button>)}
  </div><PhotoViewer photos={items} index={index} onChange={setIndex} /></>;
}
