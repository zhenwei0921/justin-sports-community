import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MemberAlbum } from '@/components/member-album';
import { useCommunity } from '@/lib/members';
import { useCommunityText } from '@/lib/community';
import brandVideo from '@/assets/lin-yu-hero-video.mp4.asset.json';
import { getPublicProfile } from '@/lib/public-profile.functions';
import { albumGroups } from '@/components/lin-yu-album';
export const Route = createFileRoute('/members/$id_/about')({
  loader: ({ params }) => getPublicProfile({ data: { id: params.id } }),
  head: ({ params }) => ({ meta: [
    { title: `${params.id === 'lin-yu' ? 'Lin Yu' : 'Member'} — About & Album | JustIn Sports` },
    { name: 'description', content: 'Explore the story and photo albums behind a JustIn Sports community member.' },
    { property: 'og:title', content: `${params.id === 'lin-yu' ? 'Lin Yu' : 'Member'} — About & Album | JustIn Sports` },
    { property: 'og:description', content: 'Sport, lifestyle and photo collections from the JustIn Sports community.' },
    { property: 'og:type', content: 'profile' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: MemberAbout,
});
function MemberAbout() {
  const { id } = Route.useParams(); const { findMember, posts } = useCommunity(); const t = useCommunityText();
  const publicMember=Route.useLoaderData();const example=findMember(id);
  const member = publicMember ? { ...publicMember, ...(example ? {clubs:example.clubs,avatar:publicMember.avatar || example.avatar}: {}) } : example;
  if (!member) return <section className="section site-container"><h1>{t('MEMBER NOT FOUND.')}</h1></section>;
  return <section className="section site-container member-about"><Button variant="outline" asChild><Link to="/members/$id" params={{ id }}><ArrowLeft />{member.name}</Link></Button><p className="section-label">{t('Details')}</p><h1 className="section-heading">{member.name}</h1><h2 className="text-xl font-bold mt-4">{t('About')}</h2><p>{t(member.bio)}</p>{id === 'lin-yu' && <video className="member-about-cover" src={brandVideo.url} poster={albumGroups[0]?.slides[0]?.src} controls playsInline preload="none" />}<MemberAlbum member={member} posts={posts.filter(p => p.memberId === id)} /></section>;
}
