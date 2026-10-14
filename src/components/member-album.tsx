import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { PhotoViewer } from '@/components/photo-viewer';
import { homeSlides, sportSlides, type Slide } from '@/components/ambassador';
import { clubs } from '@/lib/clubs';
import { programmePhotos } from '@/lib/programme-photos';
import { useLang } from '@/lib/i18n';
import type { Member, Post } from '@/lib/members';

const p = programmePhotos as Record<'taekwondo' | 'badminton' | 'running' | 'fitness', string[]>;

const linYuSlides: Slide[] = Array.from(
  new Map([homeSlides, ...Object.values(sportSlides)].flat().map((s) => [s.src, s])).values(),
);

function dedupe(photos: Slide[]): Slide[] {
  return Array.from(new Map(photos.map((s) => [s.src, s])).values());
}

export function MemberAlbum({ member, posts }: { member: Member; posts: Post[] }) {
  const { t } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  const photos = member.id === 'lin-yu'
    ? linYuSlides
    : dedupe([
        ...member.clubs.flatMap((c) => p[c].map((src) => ({ src, caption: clubs.find((x) => x.id === c)!.name }))),
        ...posts.flatMap((post) => (post.photos?.length ? post.photos : post.image ? [post.image] : [])
          .map((src) => ({ src, caption: post.text }))),
      ]);
  if (!photos.length) return null;
  return <section className="profile-album">
    <p className="section-label">{t('Photo album')}</p>
    <h2 className="section-heading">{t('IN PICTURES.')}</h2>
    <div className="album-grid">
      {photos.map((s, i) => (
        <button key={s.src} type="button" onClick={() => setOpen(i)} aria-label={`Open ${s.caption}`}>
          <img src={s.src} alt={`${member.name} — ${s.caption}`} loading="lazy" />
          <span>{t(s.caption)}</span>
        </button>
      ))}
    </div>
    {member.id === 'lin-yu' && <Link to="/lin-yu" className="amb-album-btn">{t('View full album')} <ArrowRight size={18} /></Link>}
    <PhotoViewer photos={photos} index={open} onChange={setOpen} />
  </section>;
}
