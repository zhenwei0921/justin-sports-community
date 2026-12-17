import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowUpRight, Heart, ShoppingBag, ShoppingCart, UserRound, Package, PackageCheck, Ticket, MapPin } from 'lucide-react';
import { EventAutoCover } from '@/components/event-cover';
import { Button } from '@/components/ui/button';
import { merchantOffers, type Offer } from '@/lib/phase-two';
import { findMerchant } from '@/lib/catalog';
import { resolveStoreSellerName, useStoreSellerDirectory } from '@/lib/store-seller';
import { listShopProducts } from '@/lib/shop-products.functions';
import { demoOfferProduct, productOffer, type ShopProduct } from '@/lib/shop-products';
import { useCommunityText } from '@/lib/community';
import { StoreAccountPanel, useStoreState } from '@/components/store-shopping';

type Item = { offer: Offer; seller: { to: '/merchants/$id' | '/members/$id'; id: string; name: string } | null; product?: ShopProduct };

/** Store 2.0 embedded in Community: icon sub-navigation and the familiar two-column masonry wall. */
export function StoreWall() {
  const t = useCommunityText();
  const [section, setSection] = useState<'shop'|'cart'|'wishlist'|'orders'|'vouchers'|'addresses'|'sellerOrders'|'myProducts'>('shop');
  const loadProducts = useServerFn(listShopProducts);
  const listed = useQuery({ queryKey: ['shop-products'], queryFn: () => loadProducts() });
  const { state } = useStoreState();
  const rememberCommunityStorePosition = () => {
    try {
      sessionStorage.setItem('justin-community-store-return', JSON.stringify({ scrollY: window.scrollY }));
    } catch {
      // Returning to the Store still works even when session storage is unavailable.
    }
  };
  const products = listed.data ?? [];
  const sellerDirectory = useStoreSellerDirectory();
  const sellerName = (key: string) => resolveStoreSellerName(key, sellerDirectory);
  const items: Item[] = [
    ...products.map(p => { const name = sellerName(p.sellerKey); return { offer: productOffer(p), seller: name ? { to: '/members/$id' as const, id: p.sellerKey, name } : null, product: p }; }),
    ...merchantOffers.filter(o => o.kind === 'product' || o.kind === 'membership').map(o => { const m = findMerchant(o.merchantId); return { offer: o, seller: m ? { to: '/merchants/$id' as const, id: m.id, name: m.name } : null }; }),
  ];
  const nav = [
    { id: 'shop', label: 'Shop', icon: ShoppingBag },
    { id: 'cart', label: 'Cart', icon: ShoppingCart, count: state.cart.reduce((n, x) => n + x.quantity, 0) },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, count: state.wishlist.length },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'vouchers', label: 'Vouchers', icon: Ticket },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'sellerOrders', label: 'Seller orders', icon: PackageCheck },
    { id: 'myProducts', label: 'My products', icon: Package },
  ] as const;
  return <>
    <nav className="flex items-center gap-2 overflow-x-auto border-b border-border px-1 py-3" aria-label={t('Store sections')}>
      {nav.map(item => <Button key={item.id} type="button" variant={section === item.id ? 'secondary' : 'ghost'} size="sm" aria-pressed={section === item.id} className="shrink-0 gap-2 rounded-full" onClick={() => setSection(item.id)}>
        <item.icon size={17}/><span>{t(item.label)}</span>{'count' in item && item.count > 0 ? <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{item.count}</span> : null}
      </Button>)}
    </nav>
    {section === 'shop' ? <>
      <div className="plaza-matrix" role="tabpanel" aria-label={t('Store')}>{[0, 1].map(column => <div className="plaza-column" key={column}>{items.filter((_, i) => i % 2 === column).map(({ offer: o, seller, product }) => {
        return <article className="plaza-card" key={o.id}>
          {product ? <Link to="/store/$productId" params={{ productId: product.id }} onClick={rememberCommunityStorePosition} className="plaza-media">{o.image ? <img src={o.image} alt={t(o.title)} loading="lazy" /> : <EventAutoCover title={t(o.title)} sport="badminton" label={t('Products')} />}</Link> : <Link to="/store/$productId" params={{ productId: o.id }} onClick={rememberCommunityStorePosition} className="plaza-media">{o.image ? <img src={o.image} alt={t(o.title)} loading="lazy" /> : <EventAutoCover title={t(o.title)} sport={findMerchant(o.merchantId)?.sport ?? 'badminton'} label={t(o.kind === 'membership' ? 'Membership' : 'Products')} />}</Link>}
          <div className="plaza-card-body">
            <div className="plaza-card-meta"><span>{t(o.kind === 'membership' ? 'Membership' : 'Products')}</span>{seller && <Link to={seller.to} params={{ id: seller.id }} className="plaza-club-tag">{seller.name}<ArrowUpRight size={12} /></Link>}</div>
            <Link to="/store/$productId" params={{ productId: product?.id ?? o.id }} onClick={rememberCommunityStorePosition} className="plaza-caption">{t(o.title)}</Link>
            <div className="plaza-card-actions"><strong>{o.price ? `RM ${Number(o.price).toFixed(2).replace(/\.00$/, '')}` : t('Free')}</strong><Link to="/store/$productId" params={{ productId: product?.id ?? o.id }} onClick={rememberCommunityStorePosition} className="store-view-details">View Details ↗</Link></div>
          </div>
        </article>;
      })}</div>)}</div>
      {!items.length && <div className="arena-empty"><h2>{t('No products yet.')}</h2></div>}
    </> : <StoreAccountPanel products={[...products, ...merchantOffers.filter(o => o.kind === 'product' || o.kind === 'membership').map(demoOfferProduct)]} initialTab={section} />}
  </>;
}
