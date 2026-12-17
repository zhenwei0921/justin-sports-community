import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Heart, ShoppingCart, Package, PackageCheck, Ticket, MapPin, ShoppingBag, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EventAutoCover } from '@/components/event-cover';
import { merchantOffers } from '@/lib/phase-two';
import { demoOfferProduct, productOffer } from '@/lib/shop-products';
import { findMerchant } from '@/lib/catalog';
import { resolveStoreSellerName, useStoreSellerDirectory } from '@/lib/store-seller';
import { useCommunityText } from '@/lib/community';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { AddProduct, ProductPhotos } from '@/components/add-product';
import { listShopProducts } from '@/lib/shop-products.functions';
import { StoreAccountPanel, useStoreState } from '@/components/store-shopping';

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
type StoreSection = 'shop'|'cart'|'wishlist'|'orders'|'vouchers'|'addresses'|'sellerOrders'|'myProducts';
function StorePage() {
  const t = useCommunityText();
  const [section, setSection] = useState<StoreSection>('shop');
  const loadProducts = useServerFn(listShopProducts);
  const listed = useQuery({ queryKey: ['shop-products'], queryFn: () => loadProducts() });
  const { state } = useStoreState();
  const listedProducts = listed.data ?? [];
  const offers = merchantOffers.filter(o => o.kind === 'product' || o.kind === 'membership');
  const accountProducts = [...listedProducts, ...offers.map(demoOfferProduct)];
  const [seller, setSeller] = useState<'all' | 'justin' | 'community'>('all');
  const isJustin = (key: string) => key === 'justin-sports' || !!findMerchant(key)?.official;
  const sellerDirectory = useStoreSellerDirectory();
  const sellerName = (key: string) => resolveStoreSellerName(key, sellerDirectory);
  const nav = [
    { id: 'shop', label: 'Shop', icon: ShoppingBag },
    { id: 'cart', label: 'Cart', icon: ShoppingCart, count: state.cart.reduce((n,x)=>n+x.quantity,0) },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, count: state.wishlist.length },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'vouchers', label: 'Vouchers', icon: Ticket },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'sellerOrders', label: 'Seller orders', icon: PackageCheck },
    { id: 'myProducts', label: 'My products', icon: Package },
  ] as const;
  return <section className="section site-container store-page">
    <div className="section-head">
      <div><p className="section-label mb-4">{t('JustIn Store')}</p><h1 className="section-heading">{section === 'shop' ? <>{t('GEAR UP.')} <em>{t('JOIN IN.')}</em></> : <>{t(nav.find(x=>x.id===section)?.label ?? 'Store')}</>}</h1></div>
      <div className="flex flex-wrap gap-2"><AddProduct/></div>
      <p className="section-intro">{t('Training shirts, memberships and more from our clubs and academies. Sample prices — no real payments yet.')}</p>
    </div>
    <nav className="flex items-center gap-2 overflow-x-auto border-b border-border px-1 py-3 mb-6" aria-label={t('Store sections')}>
      {nav.map(item => <Button key={item.id} type="button" variant={section === item.id ? 'secondary' : 'ghost'} size="sm" aria-pressed={section === item.id} className="shrink-0 gap-2 rounded-full" onClick={() => setSection(item.id)}>
        <item.icon size={17}/><span>{t(item.label)}</span>{'count' in item && item.count > 0 ? <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{item.count}</span> : null}
      </Button>)}
    </nav>
    {section === 'shop' ? <>
      <div className="flex gap-2 mb-4" role="group" aria-label={t('Seller')}>{([['all', 'All sellers'], ['justin', 'JustIn Sports'], ['community', 'Community sellers']] as const).map(([id, label]) => <Button key={id} type="button" size="sm" variant={seller === id ? 'secondary' : 'ghost'} aria-pressed={seller === id} className="rounded-full" onClick={() => setSeller(id)}>{t(label)}</Button>)}</div>
      <div className="program-grid">
        {listedProducts.filter(p => seller === 'all' || (seller === 'justin') === isJustin(p.sellerKey)).map(p => {
          const offer = productOffer(p);
          return <article className="program-item" key={p.id}>
            <Link to="/store/$productId" params={{ productId: p.id }}>
              {p.image ? <img className="program-photo" src={p.image} alt={t(p.title)} loading="lazy"/> : <EventAutoCover title={t(p.title)} sport="badminton" label={t('Products')}/>}
              <span className="section-label">PRODUCT</span><h3>{t(p.title)}</h3>
            </Link>
            <p>{t(p.description)}</p>
            <div className="offer-bottom"><strong>RM {p.price.toFixed(2)}</strong><Link to="/store/$productId" params={{ productId: p.id }} className="store-view-details">View Details ↗</Link></div>
            <ProductPhotos product={p}/>
            {sellerName(p.sellerKey) && <Link to="/members/$id" params={{id:p.sellerKey}} className="text-primary store-merchant">{sellerName(p.sellerKey)}</Link>}
          </article>;
        })}
        {(seller === 'community' ? [] : offers).map(o => {
          const merchant = findMerchant(o.merchantId);
          return <article className="program-item offer-item" key={o.id}>
            <Link to="/store/$productId" params={{productId:o.id}}>
              {o.image ? <img className="program-photo" src={o.image} alt={t(o.title)} loading="lazy"/> : <EventAutoCover title={t(o.title)} sport={merchant?.sport ?? 'badminton'} label={t(o.kind === 'membership' ? 'Membership' : 'Products')}/>}
              <span className="section-label">{t(o.kind === 'membership' ? 'Membership' : 'Products')}</span><h3>{t(o.title)}</h3>
            </Link>
            <p>{t(o.description)}</p>
            <div className="offer-bottom"><strong>{o.price ? `RM ${o.price.toFixed(2)}` : t('Free')}</strong><Link to="/store/$productId" params={{productId:o.id}} className="store-view-details">View Details ↗</Link></div>
            {merchant && <Link to="/merchants/$id" params={{id:merchant.id}} className="text-primary store-merchant">{merchant.name}</Link>}
          </article>;
        })}
      </div>
      {!listedProducts.length && !offers.length && <p className="text-muted-foreground mt-6">No member products listed yet. Browse club memberships and programmes above.</p>}
    </>: <StoreAccountPanel products={accountProducts} initialTab={section} />}
  </section>;
}
