import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowUpRight, Heart, ShoppingBag, ShoppingCart, UserRound, Package, PackageCheck, Ticket, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { QuickCheckout } from '@/components/quick-checkout';
import { merchantOffers, type Offer } from '@/lib/phase-two';
import { findMerchant } from '@/lib/catalog';
import { listShopProducts } from '@/lib/shop-products.functions';
import { productOffer, type ShopProduct } from '@/lib/shop-products';
import { useCommunityText } from '@/lib/community';
import { autoTone } from '@/lib/post-backgrounds';
import { StoreAccountPanel, StoreProductActions, useStoreState } from '@/components/store-shopping';

type Item = { offer: Offer; seller: { to: '/merchants/$id' | '/members/$id'; id: string; name: string } | null; product?: ShopProduct };

/** Store 2.0 embedded in Community: icon sub-navigation and the familiar two-column masonry wall. */
export function StoreWall() {
  const t = useCommunityText();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [section, setSection] = useState<'shop'|'cart'|'wishlist'|'orders'|'vouchers'|'addresses'|'sellerOrders'>('shop');
  const loadProducts = useServerFn(listShopProducts);
  const listed = useQuery({ queryKey: ['shop-products'], queryFn: () => loadProducts() });
  const { state } = useStoreState();
  const products = listed.data ?? [];
  const items: Item[] = [
    ...products.map(p => ({ offer: productOffer(p), seller: { to: '/members/$id' as const, id: p.sellerKey, name: t('View seller') }, product: p })),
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
          {product ? <Link to="/store/$productId" params={{ productId: product.id }} className="plaza-media"><img src={o.image || '/placeholder.svg'} alt={t(o.title)} loading="lazy" /></Link> : o.image ? <button type="button" className="plaza-media" aria-label={t(o.title)} onClick={() => setOffer(o)}><img src={o.image} alt={t(o.title)} loading="lazy" /></button> : <Button variant="ghost" className="plaza-text-cover" data-tone={autoTone(o.id)} aria-label={t(o.title)} onClick={() => setOffer(o)}><span>{t(o.kind === 'membership' ? 'Membership' : 'Products')}</span><strong>{t(o.title)}</strong><small>{o.price ? `RM ${o.price}` : t('Free')} · JUSTIN STORE</small></Button>}
          <div className="plaza-card-body">
            <div className="plaza-card-meta"><span>{t(o.kind === 'membership' ? 'Membership' : 'Products')}</span>{seller && <Link to={seller.to} params={{ id: seller.id }} className="plaza-club-tag">{seller.name}<ArrowUpRight size={12} /></Link>}</div>
            {product ? <Link to="/store/$productId" params={{ productId: product.id }} className="plaza-caption">{t(o.title)}</Link> : <button type="button" className="plaza-caption" onClick={() => setOffer(o)}>{t(o.title)}</button>}
            <div className="plaza-card-actions"><strong>{o.price ? `RM ${o.price}` : t('Free')}</strong>{product ? <StoreProductActions product={product} compact /> : <Button variant="outline" size="sm" onClick={() => setOffer(o)}>{t('Buy')}</Button>}</div>
          </div>
        </article>;
      })}</div>)}</div>
      {!items.length && <div className="arena-empty"><h2>{t('No products yet.')}</h2></div>}
    </> : <StoreAccountPanel products={products} initialTab={section} />}
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </>;
}
