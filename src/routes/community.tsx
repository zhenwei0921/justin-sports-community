import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ClubGrid, CommunitySection, MovementStrip } from '@/components/sports-site';
import { JoinButton } from '@/components/join-form';
import { EnlargablePhoto } from '@/components/photo-viewer';
import { CommunityFeed } from '@/components/community-feed';
import { useLang } from '@/lib/i18n';
import { clubs } from '@/lib/clubs';
import { communityPhotos } from '@/lib/programme-photos';

const galleryPhotos = [
  ...communityPhotos,
  ...clubs.map(c => c.gallery[0]),
];

export const Route = createFileRoute('/community')({
  head: () => ({ meta: [
    { title: 'Community | JustIn Sports' },
    { name: 'description', content: 'One community, shared energy. Meet the people behind JustIn Sports — four sports, one family, and a place for everyone who loves to move.' },
    { property: 'og:title', content: 'Community | JustIn Sports' },
    { property: 'og:description', content: 'More than a sport. A sense of belonging. Discover the JustIn Sports community.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: CommunityPage,
});

function CommunityPage() {
  const { t } = useLang();
  const photos = galleryPhotos.map(src => ({ src, caption: t('JustIn Sports community') }));
  return <>
    <section className="hero club-hero">
      <img src={communityPhotos[0]} alt="JustIn Sports community training together" width={1536} height={1024} className="hero-image" />
      <div className="site-container hero-content">
        <p className="eyebrow"><span className="eyebrow-dot" />{t('The people behind the movement')}</p>
        <h1 className="hero-title">{t('ONE COMMUNITY.')}<br /><em>{t('SHARED ENERGY.')}</em></h1>
        <p className="hero-description">{t('Four sports, one family. However you like to move, there is a crew here waiting to move with you.')}</p>
        <div className="hero-actions">
          <Button variant="sport" asChild><a href="#clubs">{t('Meet the clubs')}<ArrowDown /></a></Button>
          <JoinButton />
        </div>
      </div>
      <div className="site-container hero-bottom"><span>{t('JustIn Sports Community')}</span><span>{t('ONE COMMUNITY. SHARED ENERGY.')}</span></div>
    </section>
    <MovementStrip />
    <CommunityFeed />
    <CommunitySection />
    <section id="clubs" className="section site-container">
      <div className="section-head">
        <div>
          <p className="section-label mb-4">{t('Four sports. One family.')}</p>
          <h2 className="section-heading">{t('FIND YOUR')} <em>{t('CREW.')}</em></h2>
        </div>
        <p className="section-intro">{t('Every club has its own rhythm, its own people and its own story. Pick one — or try them all.')}</p>
      </div>
      <ClubGrid />
    </section>
    <section className="section site-container gallery-section">
      <div className="section-head">
        <div>
          <p className="section-label mb-4">{t('From the community')}</p>
          <h2 className="section-heading">{t('CAUGHT IN')} <em>{t('ACTION.')}</em></h2>
        </div>
        <p className="section-intro">{t('Real training, real people. A glimpse of what it looks like to show up and move with us.')}</p>
      </div>
      <div className="photo-gallery">{galleryPhotos.map((g, i) => <figure key={i} className={`gallery-shot shot-${(i % 3) + 1}`}><EnlargablePhoto photos={photos} src={g} alt="JustIn Sports community in action" width={1024} height={1024} loading="lazy" /></figure>)}</div>
    </section>
    <div className="site-container closing-band">
      <div>
        <p className="section-label mb-2">{t('Ready when you are')}</p>
        <h2 className="closing-title">{t('YOUR CREW IS')} <span className="text-primary">{t('WAITING.')}</span></h2>
      </div>
      <Button variant="sportOutline" asChild><Link to="/" hash="clubs">{t('Back to home')}<ArrowUpRight /></Link></Button>
    </div>
  </>;
}
