import { Link } from '@tanstack/react-router';
import { ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EnlargablePhoto } from '@/components/photo-viewer';
import { CommunitySection, MovementStrip } from '@/components/sports-site';
import { clubs, taekwondoTenets } from '@/lib/clubs';
import { programmePhotos } from '@/lib/programme-photos';
import { useLang } from '@/lib/i18n';
import taekwondoHero from '@/assets/taekwondo.jpg';

const academy = clubs.find(c => c.id === 'taekwondo');
const tenetPhotos = [...programmePhotos.taekwondo, ...(academy?.gallery ?? [])];

export function TenetsPage() {
  const { t } = useLang();
  return <>
    <section className="hero club-hero">
      <img src={taekwondoHero} alt="Taekwondo athletes training together" width={1536} height={1024} className="hero-image" />
      <div className="site-container hero-content">
        <p className="eyebrow"><span className="eyebrow-dot" />{t('The spirit of Taekwondo')}</p>
        <h1 className="hero-title">{t('THE FIVE')}<br /><em>{t('TENETS.')}</em></h1>
        <p className="hero-description">{t('Taekwondo is more than kicks, belts and bouts. These five principles shape how we train, how we treat each other and who we become — on the mat and well beyond it.')}</p>
        <div className="hero-actions">
          <Button variant="sport" asChild><a href="#tenets">{t('Meet the tenets')}<ArrowDown /></a></Button>
          <Button variant="sportOutline" asChild><Link to="/taekwondo">{t('Back to the academy')}<ArrowLeft /></Link></Button>
        </div>
      </div>
      <div className="site-container hero-bottom hero-bottom-wide"><span>예의 · 염치 · 인내 · 극기 · 백절불굴</span><span>{taekwondoTenets.map(t2 => t(t2.en)).join(' · ')}</span></div>
    </section>
    <MovementStrip variant="taekwondo" />
    <section id="tenets" className="section site-container">
      <div className="section-head">
        <div><p className="section-label mb-4">{t('What we stand for')}</p><h2 className="section-heading">{t('MORE THAN')} <em>{t('A SPORT.')}</em></h2></div>
        <p className="section-intro">{t('Five principles, practised every session. They are the reason we bow in, and the reason we keep showing up.')}</p>
      </div>
      <div className="tenet-list">
        {taekwondoTenets.map((tenet, i) => <article className="tenet-item" key={tenet.en}>
          <span className="tenet-number">0{i + 1}</span>
          <EnlargablePhoto photos={taekwondoTenets.map((tenet, i) => ({ src: tenetPhotos[i], caption: `${tenet.en} in practice` }))} className="tenet-photo" src={tenetPhotos[i]} alt={`${tenet.en} in practice`} width={768} height={512} loading="lazy" />
          <div className="tenet-body">
            <h2>{t(tenet.en)}</h2>
            <p className="tenet-ko">{tenet.ko} · {tenet.hangul}</p>
            <p>{t(tenet.meaning)}</p>
          </div>
        </article>)}
      </div>
    </section>
    <CommunitySection />
    <div className="site-container closing-band">
      <div><p className="section-label mb-2">{t('Train with us')}</p><h2 className="closing-title">{t('LIVE THE')} <span className="text-primary">{t('TENETS.')}</span></h2></div>
      <Button variant="sport" asChild><Link to="/taekwondo">{t('Explore the academy')}<ArrowRight /></Link></Button>
    </div>
  </>;
}
