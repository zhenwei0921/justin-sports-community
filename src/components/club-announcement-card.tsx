import { useState } from 'react';
import { Megaphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PhotoViewer } from '@/components/photo-viewer';
import { useCommunityText } from '@/lib/community';
import type { ClubAnnouncement } from '@/lib/club-chat.functions';

/** A club announcement is a distinct card, never a regular post: the tag and the accent border say so. */
export function ClubAnnouncementCard({ item }: { item: ClubAnnouncement }) {
  const t = useCommunityText();
  const [open, setOpen] = useState<number | null>(null);
  const photos = item.photos;
  return <article className="club-announcement">
    <header>
      <span className="club-announcement-tag"><Megaphone size={14} />{t('Announcement')}</span>
      <strong>{item.club}</strong>
      <small>{new Date(item.createdAt).toLocaleDateString()}</small>
    </header>
    {item.title && <h3>{item.title}</h3>}
    {item.body && <p>{item.body}</p>}
    {photos.length > 0 && <div className="club-announcement-photos">{photos.map((src, i) => <Button key={i} variant="ghost" onClick={() => setOpen(i)} aria-label={`${t('Open photo')} ${i + 1}`}><img src={src} alt="" loading="lazy" /></Button>)}</div>}
    <footer>{t('Posted by')} {item.author}</footer>
    <PhotoViewer photos={photos.map(src => ({ src, caption: item.title || item.body }))} index={open} onChange={setOpen} />
  </article>;
}
