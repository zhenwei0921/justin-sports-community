import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PhotoViewer } from '@/components/photo-viewer';
import { type Slide } from '@/components/ambassador';
import { albumGroups } from '@/components/lin-yu-album';
import { clubs, type ClubId } from '@/lib/clubs';
import { programmePhotos } from '@/lib/programme-photos';
import { useLang } from '@/lib/i18n';
import type { Member, Post } from '@/lib/members';

const p: Record<ClubId, string[]> = programmePhotos;

type Group = { id: string; label: string; slides: Slide[] };

function dedupe(photos: Slide[]): Slide[] {
  return Array.from(new Map(photos.map((s) => [s.src, s])).values());
}

export function memberGroups(member: Member, posts: Post[]): Group[] {
  if (member.id === 'lin-yu') return albumGroups.filter((g) => g.slides.length);
  return clubs
    .map((c) => ({
      id: c.id,
      label: c.name,
      slides: dedupe([
        ...posts.filter((x) => x.sport === c.id).flatMap((x) => (x.photos?.length ? x.photos : x.image ? [x.image] : []).map((src) => ({ src, caption: x.text }))),
        ...(member.clubs.includes(c.id) ? p[c.id as keyof typeof p].map((src) => ({ src, caption: c.name })) : []),
      ]),
    }))
    .filter((g) => g.slides.length);
}

export function MemberAlbum({ member, posts }: { member: Member; posts: Post[] }) {
  const { t } = useLang();
  const [tab, setTab] = useState('all');
  const [open, setOpen] = useState<number | null>(null);
  const groups = memberGroups(member, posts);
  const all = dedupe(groups.flatMap((g) => g.slides));
  const photos = tab === 'all' ? all : groups.find((g) => g.id === tab)?.slides ?? all;
  if (!all.length) return <p className="text-muted-foreground">{t('No photos yet.')}</p>;
  return <section className="profile-album">
    <div className="album-tabs" role="tablist">
      {[{ id: 'all', label: 'All', slides: all }, ...groups].map((g) => (
        <Button variant="ghost" key={g.id} type="button" role="tab" aria-selected={tab === g.id} className={tab === g.id ? 'is-active' : ''} onClick={() => { setTab(g.id); setOpen(null); }}>
          {t(g.label)} <small>{g.slides.length}</small>
        </Button>
      ))}
    </div>
    <div className="album-grid">
      {photos.map((s, i) => (
        <Button variant="ghost" className="member-album-photo" key={s.src} type="button" onClick={() => setOpen(i)} aria-label={`Open ${s.caption}`}>
          <img src={s.src} alt={`${member.name} — ${s.caption}`} loading="lazy" />
          <span>{t(s.caption)}</span>
        </Button>
      ))}
    </div>
    {member.id === 'lin-yu' && <Link to="/lin-yu" className="amb-album-btn">{t('View full album')} <ArrowRight size={18} /></Link>}
    <PhotoViewer photos={photos} index={open} onChange={setOpen} />
  </section>;
}
