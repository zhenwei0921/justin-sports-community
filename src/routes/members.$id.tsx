import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, PostCard } from '@/components/community-feed';
import { MemberAlbum } from '@/components/member-album';
import { clubs } from '@/lib/clubs';
import { useLang } from '@/lib/i18n';
import { useCommunity } from '@/lib/members';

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
        <p className="profile-bio">{member.id === 'me' ? t(member.bio) : member.bio}</p>
        <div className="profile-stats"><span><strong>{mine.length}</strong>{t('Posts')}</span><span><strong>{member.sessions}</strong>{t('Sessions')}</span><span><strong>{member.clubs.length}</strong>{t('Clubs')}</span></div>
        <div className="profile-clubs">{member.clubs.map(c => <span key={c} className="feed-tag">{t(clubs.find(x => x.id === c)!.name)}</span>)}</div>
      </div>
    </header>
    <div className="feed-main">{mine.length ? mine.map(p => <PostCard key={p.id} post={p} member={member} />) : <p className="text-muted-foreground">{t('No posts yet.')}</p>}</div>
    <MemberAlbum member={member} posts={mine} />
  </section>;
}
