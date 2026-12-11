import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { QuickCheckout } from '@/components/quick-checkout';
import { merchantOffers, type Offer } from '@/lib/phase-two';
import { findMerchant } from '@/lib/catalog';
import { listShopProducts } from '@/lib/shop-products.functions';
import { productOffer } from '@/lib/shop-products';
import { useCommunityText } from '@/lib/community';
import { autoTone } from '@/lib/post-backgrounds';

type Item = { offer: Offer; seller: { to: '/merchants/$id' | '/members/$id'; id: string; name: string } | null };

/** The Store inside Community: same two-column wall and card look as the Explore posts, with checkout opening in place. */
export function StoreWall() {
  const t = useCommunityText();
  const [offer, setOffer] = useState<Offer | null>(null);
  const loadProducts = useServerFn(listShopProducts);
  const listed = useQuery({ queryKey: ['shop-products'], queryFn: () => loadProducts() });
  const items: Item[] = [
    ...(listed.data ?? []).map(p => ({ offer: productOffer(p), seller: { to: '/members/$id' as const, id: p.sellerKey, name: t('View seller') } })),
    ...merchantOffers.filter(o => o.kind === 'product' || o.kind === 'membership').map(o => { const m = findMerchant(o.merchantId); return { offer: o, seller: m ? { to: '/merchants/$id' as const, id: m.id, name: m.name } : null }; }),
  ];
  return <>
    <div className="plaza-matrix" role="tabpanel" aria-label={t('Store')}>{[0, 1].map(column => <div className="plaza-column" key={column}>{items.filter((_, i) => i % 2 === column).map(({ offer: o, seller }) => <article className="plaza-card" key={o.id}>
      {o.image
        ? <button type="button" className="plaza-media" aria-label={t(o.title)} onClick={() => setOffer(o)}><img src={o.image} alt={t(o.title)} loading="lazy" /></button>
        : <Button variant="ghost" className="plaza-text-cover" data-tone={autoTone(o.id)} aria-label={t(o.title)} onClick={() => setOffer(o)}><span>{t(o.kind === 'membership' ? 'Membership' : 'Products')}</span><strong>{t(o.title)}</strong><small>{o.price ? `RM ${o.price}` : t('Free')} · JUSTIN STORE</small></Button>}
      <div className="plaza-card-body">
        <div className="plaza-card-meta"><span>{t(o.kind === 'membership' ? 'Membership' : 'Products')}</span>{seller && <Link to={seller.to} params={{ id: seller.id }} className="plaza-club-tag">{seller.name}<ArrowUpRight size={12} /></Link>}</div>
        <Button variant="ghost" className="plaza-caption" onClick={() => setOffer(o)}>{t(o.title)}</Button>
        <div className="plaza-card-actions"><strong>{o.price ? `RM ${o.price}` : t('Free')}</strong><Button variant="outline" size="sm" onClick={() => setOffer(o)}>{t('Buy')}</Button></div>
      </div>
    </article>)}</div>)}</div>
    {!items.length && <div className="arena-empty"><h2>{t('No products yet.')}</h2></div>}
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </>;
}
