import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/lib/i18n';
import running from '@/assets/running.jpg';

export const Route = createFileRoute('/about')({
  head: () => ({ meta: [
    { title: 'About JustIn Sports | Your Sport. Your People.' },
    { name: 'description', content: 'Meet JustIn Sports, a community built on movement, shared passions and belonging.' },
    { property: 'og:title', content: 'About JustIn Sports | Your Sport. Your People.' },
    { property: 'og:description', content: 'Different backgrounds. Shared passions. A community that moves together.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: AboutPage,
});

function AboutPage() {
  const { t } = useLang();
  return <section className="section site-container">
    <p className="section-label mb-4">{t('About Us')}</p>
    <h1 className="section-heading">JUSTIN <em>SPORTS.</em></h1>
    <p className="community-copy">{t('JustIn Sports brings people together through movement. We connect sports communities, clubs and academies so everyone can find their people and grow at their own pace.')}</p>
    <img src={running} alt={t('A community that moves with you.')} className="about-photo" width={1536} height={1024} />
    <Button variant="sport" asChild><Link to="/arena">{t('Find your community')}<ArrowUpRight /></Link></Button>
  </section>;
}