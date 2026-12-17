import { useState } from 'react';
import { z } from 'zod';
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
import { StoreWall } from '@/components/store-wall';

export const Route = createFileRoute('/store/')({
  validateSearch: z.object({ section: z.enum(['shop','cart','wishlist','orders','vouchers','addresses','sellerOrders','myProducts','notifications']).optional(), order: z.string().trim().min(1).max(40).optional() }).catch({}),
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
  return <section className="section site-container store-page">
    <div className="section-head"><div><p className="section-label mb-4">{t('JustIn Store')}</p></div></div>
    <StoreWall />
  </section>;
}
