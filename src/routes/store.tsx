import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OfferCard, QuickCheckout } from '@/components/quick-checkout';
import { merchantOffers, type Offer } from '@/lib/phase-two';
import { findMerchant } from '@/lib/catalog';
import { useCommunityText } from '@/lib/community';

export const Route = createFileRoute('/store')({
  head: () => ({ meta: [
    { title: 'Store | JustIn Sports' },
    { name: 'description', content: 'Club training shirts, memberships and session packages from JustIn Sports clubs and academies.' },
    { property: 'og:title', content: 'Store | JustIn Sports' },
    { property: 'og:description', content: 'Gear, memberships and programmes from the JustIn Sports community.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: StorePage,
});

function StorePage() {
  const t = useCommunityText();
  const [offer, setOffer] = useState<Offer | null>(null);
  const products = merchantOffers.filter(o => o.kind === 'product' || o.kind === 'membership');
  return <section className="section site-container">
    <div className="section-head">
      <div><p className="section-label mb-4">{t('JustIn Store')}</p><h1 className="section-heading">{t('GEAR UP.')} <em>{t('JOIN IN.')}</em></h1></div>
      <p className="section-intro">{t('Training shirts, memberships and more from our clubs and academies. Sample prices — no real payments yet.')}</p>
    </div>
    <div className="program-grid">{products.map(o => {
      const merchant = findMerchant(o.merchantId);
      return <div key={o.id}>
        <OfferCard offer={o} onSelect={setOffer} />
        {merchant && <Link to="/merchants/$id" params={{ id: merchant.id }} className="text-primary store-merchant">{merchant.name}<ArrowUpRight size={14} /></Link>}
      </div>;
    })}</div>
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </section>;
}
