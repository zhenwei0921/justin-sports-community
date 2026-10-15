import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowLeft, Grid3x3, Rows3, Music2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, PostCard, postPhotos } from '@/components/community-feed';
import { MemberAlbum } from '@/components/member-album';
import { MemberMusic } from '@/components/member-music';
import { LIN_YU_MUSIC_MEMBER_ID } from '@/lib/music';
import { clubs } from '@/lib/clubs';
import { useLang } from '@/lib/i18n';
import { useCommunity, type Post } from '@/lib/members';

export const Route = createFileRoute('/members/$id')({
  head: () => ({ meta: [
    { title: 'Member profile | JustIn Sports' },
    { name: 'description', content: 'See a JustIn Sports member’s clubs, training sessions and posts.' },
    { property: 'og:title', content: 'Member profile | JustIn Sports' },
    { property: 'og:description', content: 'Clubs, sessions and posts from a JustIn Sports member.' },
    { property: 'og:type', content: 'profile' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: MemberPage,
});

function MemberPage() {
  const { id } = Route.useParams();
  const { t } = useLang();
  const { findMember, posts } = useCommunity();
  const [view, setView] = useState<'feed' | 'album' | 'music'>('feed');
  const [openPost, setOpenPost] = useState<Post | null>(null);
  const member = findMember(id);
  const back = <Button variant="sportOutline" asChild><Link to="/community" hash="feed"><ArrowLeft />{t('Back to community')}</Link></Button>;
  if (!member) return <section className="section site-container profile-page"><h1 className="section-heading">{t('MEMBER NOT FOUND.')}</h1>{back}</section>;
  const mine = posts.filter(p => p.memberId === member.id);
  return <section className="section site-container profile-page">
    {back}
    <header className="profile-head">
      <Avatar member={member} size={112} />
      <div>
        <p className="section-label">{t(member.badge)}</p>
        <h1 className="section-heading">{member.name}</h1>
        <p className="text-muted-foreground">{member.handle}</p>
        <p className="profile-bio">{t(member.bio)}</p>
        <div className="profile-stats"><span><strong>{mine.length}</strong>{t('Posts')}</span><span><strong>{member.sessions}</strong>{t('Sessions')}</span><span><strong>{member.clubs.length}</strong>{t('Clubs')}</span></div>
        <div className="profile-clubs">{member.clubs.map(c => <span key={c} className="feed-tag">{t(clubs.find(x => x.id === c)?.name ?? c)}</span>)}</div>
      </div>
    </header>
    <div className="profile-tabs" role="tablist">
      <Button variant="ghost" role="tab" aria-selected={view === 'feed'} className={view === 'feed' ? 'is-active' : ''} onClick={() => setView('feed')}><Rows3 size={18} />{t('Feed')}</Button>
      <Button variant="ghost" role="tab" aria-selected={view === 'album'} className={view === 'album' ? 'is-active' : ''} onClick={() => setView('album')}><Grid3x3 size={18} />{t('Album')}</Button>
      {member.id === LIN_YU_MUSIC_MEMBER_ID && <Button variant="ghost" role="tab" aria-selected={view === 'music'} className={view === 'music' ? 'is-active' : ''} onClick={() => setView('music')}><Music2 size={18} />{t('Music')}</Button>}
    </div>
    {view === 'feed'
      ? (mine.length
        ? <div className="profile-grid">{mine.map(p => {
            const photos = postPhotos(p);
            const cover = photos[0];
            if (!cover) return null;
            return <button key={p.id} type="button" className="profile-grid-item" onClick={() => setOpenPost(p)} aria-label={p.text}>
              <img src={cover} alt={p.text} loading="lazy" />
              {photos.length > 1 && <span className="profile-grid-count">{photos.length}</span>}
            </button>;
          })}</div>
        : <p className="text-muted-foreground">{t('No posts yet.')}</p>)
      : view === 'music' && member.id === LIN_YU_MUSIC_MEMBER_ID ? <MemberMusic /> : <MemberAlbum member={member} posts={mine} />}
    {openPost && <div className="post-modal" role="dialog" aria-modal="true" onClick={() => setOpenPost(null)}>
      <button type="button" className="post-modal-close" aria-label={t('Close')} onClick={() => setOpenPost(null)}><X size={22} /></button>
      <div className="post-modal-body" onClick={e => e.stopPropagation()}>
        <PostCard post={openPost} member={member} />
      </div>
    </div>}
  </section>;
}
