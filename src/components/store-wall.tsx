import { useEffect, useState } from 'react';
import { Link, useSearch } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowUpRight, Heart, ShoppingBag, ShoppingCart, UserRound, Package, PackageCheck, Ticket, MapPin, Search, Bell } from 'lucide-react';
import { EventAutoCover } from '@/components/event-cover';
import { Button } from '@/components/ui/button';
import { merchantOffers, type Offer } from '@/lib/phase-two';
import { findMerchant } from '@/lib/catalog';
import { resolveStoreSellerName, useStoreSellerDirectory } from '@/lib/store-seller';
import { listShopProducts } from '@/lib/shop-products.functions';
import { demoOfferProduct, productOffer, type ShopProduct } from '@/lib/shop-products';
import { useCommunityText } from '@/lib/community';
import { StoreAccountPanel, useStoreState } from '@/components/store-shopping';
import { useAccount } from '@/components/account-provider';

type Item = { offer: Offer; seller: { to: '/merchants/$id' | '/members/$id'; id: string; name: string } | null; product?: ShopProduct };

/** Store 2.0 embedded in Community: icon sub-navigation and the familiar two-column masonry wall. */
export function StoreWall() {
  const t = useCommunityText();
  const { user } = useAccount();
  const search = useSearch({ from: '/store/', shouldThrow: false });
  const [section, setSection] = useState<'shop'|'cart'|'wishlist'|'orders'|'vouchers'|'addresses'|'sellerOrders'|'myProducts'|'notifications'>(search?.section ?? (search?.order ? 'orders' : 'shop'));
  useEffect(() => { if (search?.section || search?.order) setSection(search.section ?? 'orders'); }, [search?.section, search?.order]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortMode, setSortMode] = useState<'recommended'|'price-asc'|'price-desc'>('recommended');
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
  const visibleItems = items.filter(item => {
    const query = searchTerm.trim().toLocaleLowerCase();
    return !query || item.offer.title.toLocaleLowerCase().includes(query) || (item.seller?.name ?? '').toLocaleLowerCase().includes(query);
  }).sort((a,b) => sortMode === 'price-asc' ? a.offer.price-b.offer.price : sortMode === 'price-desc' ? b.offer.price-a.offer.price : 0);
  const customerNav = [
    { id: 'shop', label: 'Shop', icon: ShoppingBag },
    { id: 'cart', label: 'Cart', icon: ShoppingCart, count: state.cart.reduce((n, x) => n + x.quantity, 0) },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, count: state.wishlist.length },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'vouchers', label: 'Vouchers', icon: Ticket },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
  ] as const;
  const merchantNav = [
    { id: 'myProducts', label: 'My products', icon: Package },
    { id: 'sellerOrders', label: 'Seller orders', icon: PackageCheck },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ] as const;
  const renderTab = (item: typeof customerNav[number] | typeof merchantNav[number]) => <Button key={item.id} type="button" variant={section === item.id ? 'secondary' : 'ghost'} size="sm" aria-pressed={section === item.id} className="shrink-0 gap-2 rounded-full" onClick={() => setSection(item.id)}>
    <item.icon size={17}/><span>{t(item.label)}</span>{'count' in item && item.count > 0 ? <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{item.count}</span> : null}
  </Button>;
  return <>
    <div className="border-b border-border px-1">
      <nav className="flex items-center gap-2 overflow-x-auto py-2" aria-label={t('Store sections')}>
        {customerNav.map(renderTab)}
      </nav>
      {user && <div className="flex items-center gap-2 overflow-x-auto border-t border-dashed border-border py-2" aria-label={t('Merchant management sections')}>
        <span className="shrink-0 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t('Merchant')}</span>
        {merchantNav.map(renderTab)}
      </div>}
    </div>
    {section === 'shop' ? <>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <label className="flex min-h-10 flex-1 items-center gap-2 rounded-xl border border-border bg-card px-3"><Search size={16} className="text-muted-foreground"/><input aria-label={t('Search products or sellers')} value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} placeholder={t('Search products or sellers')} className="w-full bg-transparent text-sm outline-none"/></label>
        <select aria-label={t('Sort products')} value={sortMode} onChange={e=>setSortMode(e.target.value as typeof sortMode)} className="min-h-10 rounded-xl border border-border bg-card px-3 text-sm"><option value="recommended">{t('Recommended')}</option><option value="price-asc">{t('Price: low to high')}</option><option value="price-desc">{t('Price: high to low')}</option></select>
      </div>
      <div className="plaza-matrix" role="tabpanel" aria-label={t('Store')}>{[0, 1].map(column => <div className="plaza-column" key={column}>{visibleItems.filter((_, i) => i % 2 === column).map(({ offer: o, seller, product }) => {
        return <article className="plaza-card" key={o.id}>
          {product ? <Link to="/store/$productId" params={{ productId: product.id }} onClick={rememberCommunityStorePosition} className="plaza-media">{o.image ? <img src={o.image} alt={t(o.title)} loading="lazy" /> : <EventAutoCover title={t(o.title)} sport="badminton" label={t('Products')} />}</Link> : <Link to="/store/$productId" params={{ productId: o.id }} onClick={rememberCommunityStorePosition} className="plaza-media">{o.image ? <img src={o.image} alt={t(o.title)} loading="lazy" /> : <EventAutoCover title={t(o.title)} sport={findMerchant(o.merchantId)?.sport ?? 'badminton'} label={t(o.kind === 'membership' ? 'Membership' : 'Products')} />}</Link>}
          <div className="plaza-card-body">
            <div className="plaza-card-meta"><span>{t(o.kind === 'membership' ? 'Membership' : 'Products')}</span>{product?.stockQuantity === 0 && <span className="font-semibold text-destructive">暂时售罄</span>}{seller && <Link to={seller.to} params={{ id: seller.id }} className="plaza-club-tag">{seller.name}<ArrowUpRight size={12} /></Link>}</div>
            <Link to="/store/$productId" params={{ productId: product?.id ?? o.id }} onClick={rememberCommunityStorePosition} className="plaza-caption">{t(o.title)}</Link>
            <div className="plaza-card-actions"><strong>{o.price ? `RM ${Number(o.price).toFixed(2).replace(/\.00$/, '')}` : t('Free')}</strong><Link to="/store/$productId" params={{ productId: product?.id ?? o.id }} onClick={rememberCommunityStorePosition} className="store-view-details">View Details ↗</Link></div>
          </div>
        </article>;
      })}</div>)}</div>
      {!visibleItems.length && <div className="arena-empty"><h2>{t(items.length ? 'No matching products.' : 'No products yet.')}</h2></div>}
    </> : <StoreAccountPanel products={[...products, ...merchantOffers.filter(o => o.kind === 'product' || o.kind === 'membership').map(demoOfferProduct)]} initialTab={section} {...(search?.order ? { focusOrderId: search.order } : {})} />}
  </>;
}
