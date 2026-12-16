import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { Heart, ShoppingCart, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OfferCard, QuickCheckout } from '@/components/quick-checkout';
import { merchantOffers, type Offer } from '@/lib/phase-two';
import { findMerchant } from '@/lib/catalog';
import { useCommunityText } from '@/lib/community';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { AddProduct, ProductPhotos } from '@/components/add-product';
import { listShopProducts } from '@/lib/shop-products.functions';
import { productOffer } from '@/lib/shop-products';
import { StoreAccountPanel, StoreProductActions, useStoreState } from '@/components/store-shopping';

export const Route = createFileRoute('/store/')({
  head: () => ({ meta: [
    { title: 'Store | JustIn Sports' },
    { name: 'description', content: 'Shop sports gear, memberships and products from JustIn Sports merchants.' },
    { property: 'og:title', content: 'Store | JustIn Sports' },
    { property: 'og:description', content: 'Discover sports gear and products from the JustIn Sports community.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: StorePage,
});
function StorePage() {
  const t = useCommunityText();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [showAccount, setShowAccount] = useState(false);
  const loadProducts = useServerFn(listShopProducts);
  const listed = useQuery({ queryKey: ['shop-products'], queryFn: () => loadProducts() });
  const { state } = useStoreState();
  const products = merchantOffers.filter(o => o.kind === 'product' || o.kind === 'membership');
  if (showAccount) return <><div className="site-container pt-6"><Button variant="ghost" onClick={()=>setShowAccount(false)}>← Back to Store</Button></div><StoreAccountPanel products={listed.data ?? []}/></>;
  return <section className="section site-container store-page">
    <div className="section-head">
      <div><p className="section-label mb-4">{t('JustIn Store')}</p><h1 className="section-heading">{t('GEAR UP.')} <em>{t('JOIN IN.')}</em></h1></div>
      <div className="flex flex-wrap gap-2"><AddProduct/><Button variant="outline" onClick={()=>setShowAccount(true)}><UserRound/>My Shopping</Button><Button variant="outline" onClick={()=>setShowAccount(true)}><ShoppingCart/>Cart ({state.cart.reduce((n,x)=>n+x.quantity,0)})</Button><Button variant="outline" onClick={()=>setShowAccount(true)}><Heart/>Wishlist ({state.wishlist.length})</Button></div>
      <p className="section-intro">{t('Training shirts, memberships and more from our clubs and academies. Sample prices — no real payments yet.')}</p>
    </div>
    <div className="program-grid">
      {(listed.data ?? []).map(p => <article className="program-item" key={p.id}>
        <Link to="/store/$productId" params={{productId:p.id}}><img className="program-photo" src={p.image || '/placeholder.svg'} alt={p.title} loading="lazy"/><span className="section-label">PRODUCT</span><h3>{p.title}</h3></Link>
        <strong>RM {p.price.toFixed(2)}</strong><p>{p.description}</p>
        <StoreProductActions product={p} compact/>
        <ProductPhotos product={p}/>
        <Link to="/merchants/$id" params={{id:p.sellerKey}} className="text-primary store-merchant">View store / merchant products ↗</Link>
      </article>)}
      {products.map(o => { const merchant = findMerchant(o.merchantId); return <div key={o.id}><OfferCard offer={o} onSelect={setOffer}/>{merchant && <Link to="/merchants/$id" params={{id:merchant.id}} className="text-primary store-merchant">{merchant.name}</Link>}</div>; })}
    </div>
    {!listed.data?.length && <p className="text-muted-foreground mt-6">No member products listed yet. Browse club memberships and programmes above.</p>}
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </section>;
}
