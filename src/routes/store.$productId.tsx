import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, ChevronLeft, ChevronRight, ImageOff, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { listShopProducts } from '@/lib/shop-products.functions';
import { StoreProductActions } from '@/components/store-shopping';
import { merchantOffers } from '@/lib/phase-two';
import { findMerchant } from '@/lib/catalog';
import { members } from '@/lib/members';

export const Route = createFileRoute('/store/$productId')({ component: ProductPage });

function getSellerDisplayName(key: string) {
  const knownName = findMerchant(key)?.name ?? members.find(member => member.id === key)?.name;
  if (knownName) return knownName;
  // Existing published club identities can be stored as "club - display name - short-id".
  const parts = key.split(' - ').map(part => part.trim()).filter(Boolean);
  if (parts.length >= 3 && /^(club|academy|member)$/i.test(parts[0])) {
    return parts.slice(1, -1).join(' ').toLocaleUpperCase();
  }
  // Never show an internal identity key as a public seller name.
  if (/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(key) || /^[a-z]+\\s*[-_:]\\s*[0-9a-f-]{8,}$/i.test(key)) return '';
  return key;
}

function ProductPage() {
  const { productId } = Route.useParams();
  const load = useServerFn(listShopProducts);
  const { data = [], isPending, isError, refetch } = useQuery({ queryKey: ['shop-products'], queryFn: () => load() });
  const product = data.find(p => p.id === productId);
  const offer = merchantOffers.find(item => item.id === productId && (item.kind === 'product' || item.kind === 'membership'));
  const merchant = offer ? findMerchant(offer.merchantId) : null;
  const sellerDisplayName = product ? getSellerDisplayName(product.sellerKey) : '';
  const [activePhoto, setActivePhoto] = useState(0);
  const [quantity, setQuantity] = useState(1);

  if (isPending && !offer) return <section className="section site-container"><div className="animate-pulse grid gap-8 md:grid-cols-2"><div className="aspect-square rounded-2xl bg-muted"/><div className="space-y-4"><div className="h-8 w-2/3 rounded bg-muted"/><div className="h-6 w-1/3 rounded bg-muted"/><div className="h-24 rounded bg-muted"/></div></div></section>;
  if (isError && !offer) return <section className="section site-container"><p className="text-destructive">Product details could not be loaded.</p><Button variant="outline" onClick={() => void refetch()}>Try again</Button><div className="mt-4"><Link to="/store">Back to Store</Link></div></section>;
  if (!product && offer) return <section className="section site-container"><Link to="/store" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft size={16}/>Back to Store</Link><div className="grid items-start gap-8 md:grid-cols-2"><div className="overflow-hidden rounded-2xl border bg-muted">{offer.image ? <img src={offer.image} alt={offer.title} className="aspect-square w-full object-cover"/> : <div className="grid aspect-square place-items-center p-8 text-center"><span className="section-label">JUSTIN STORE</span><h2 className="mt-3 text-3xl font-bold">{offer.title}</h2></div>}</div><div className="space-y-5"><p className="section-label">JUSTIN STORE · {offer.kind === 'membership' ? 'MEMBERSHIP' : 'CLUB PRODUCT'}</p><h1 className="text-3xl font-bold">{offer.title}</h1><p className="text-2xl font-bold">RM {offer.price.toFixed(2)}</p><p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{offer.description}</p>{merchant && <div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">PROVIDED BY</p><Link to="/merchants/$id" params={{id:merchant.id}} className="font-semibold text-primary">{merchant.name} ↗</Link></div>}<p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">This is a club catalogue offer. The merchant must publish it as a real Store product before Add to Cart and seller order tracking can be enabled. No payment or membership is activated from this preview.</p></div></div></section>;
  if (!product) return <section className="section site-container"><h1 className="text-2xl font-bold">Product not found</h1><p className="mt-2 text-muted-foreground">This product may have been removed or is no longer available.</p><Link className="mt-4 inline-flex text-primary" to="/store">Back to Store</Link></section>;

  const photos = product.photos.length ? product.photos : product.image ? [{ path: 'cover', url: product.image }] : [];
  const photo = photos[activePhoto] ?? photos[0];

  return <section className="section site-container">
    <Link to="/store" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={16}/>Back to Store</Link>
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,.9fr)] lg:gap-12">
      <div className="min-w-0 space-y-3">
        <div className="relative overflow-hidden rounded-2xl border bg-muted">
          {photo ? <img src={photo.url} alt={product.title} className="aspect-square w-full object-contain md:object-cover" /> : <div className="grid aspect-square place-items-center text-muted-foreground"><ImageOff size={40}/><span className="mt-2 text-sm">No product photos</span></div>}
          {photos.length > 1 && <>
            <Button type="button" size="icon" variant="secondary" aria-label="Previous photo" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full shadow" onClick={() => setActivePhoto(i => (i - 1 + photos.length) % photos.length)}><ChevronLeft/></Button>
            <Button type="button" size="icon" variant="secondary" aria-label="Next photo" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full shadow" onClick={() => setActivePhoto(i => (i + 1) % photos.length)}><ChevronRight/></Button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/65 px-3 py-1 text-xs text-white">{activePhoto + 1} / {photos.length}</span>
          </>}
        </div>
        {photos.length > 1 && <div className="flex gap-2 overflow-x-auto pb-1">{photos.map((item, index) => <button key={item.path} type="button" aria-label={`View product photo ${index + 1}`} aria-pressed={activePhoto === index} onClick={() => setActivePhoto(index)} className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${activePhoto === index ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100'}`}><img src={item.url} alt="" className="h-full w-full object-cover"/></button>)}</div>}
      </div>

      <div className="min-w-0 space-y-6 lg:sticky lg:top-24">
        <div className="space-y-3">
          <p className="section-label">JUSTIN STORE · PRODUCT</p>
          <h1 className="text-3xl font-bold leading-tight md:text-4xl">{product.title}</h1>
          <p className="text-2xl font-bold tracking-tight">RM {product.price.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground">Listed {new Date(product.createdAt).toLocaleDateString()}</p>
        </div>

        <div className="border-y py-5">
          <h2 className="mb-2 text-sm font-semibold">Product description</h2>
          <p className="whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground">{product.description || 'The seller has not added a product description yet.'}</p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-semibold">Quantity</span>
            <div className="flex items-center gap-3 rounded-full border p-1">
              <Button type="button" size="icon" variant="ghost" className="h-9 w-9 rounded-full" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(q => Math.max(1, q - 1))}>−</Button>
              <span className="min-w-6 text-center text-sm font-semibold tabular-nums">{quantity}</span>
              <Button type="button" size="icon" variant="ghost" className="h-9 w-9 rounded-full" aria-label="Increase quantity" disabled={quantity >= 99} onClick={() => setQuantity(q => Math.min(99, q + 1))}>+</Button>
            </div>
          </div>
          <StoreProductActions product={product} quantity={quantity}/>
          <p className="text-xs text-muted-foreground">Add to Cart saves this quantity to your JustIn Store cart. Checkout is a test flow; no payment gateway is connected.</p>
        </div>

        <div className="rounded-2xl border p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sold by</p>
          {sellerDisplayName ? <Link to="/members/$id" params={{id:product.sellerKey}} className="inline-flex items-center gap-2 font-semibold hover:text-primary"><span className="grid h-10 w-10 place-items-center rounded-full bg-muted"><Store size={18}/></span><span>{sellerDisplayName}</span><span aria-hidden>↗</span></Link> : <span className="inline-flex items-center gap-2 font-semibold"><span className="grid h-10 w-10 place-items-center rounded-full bg-muted"><Store size={18}/></span><span>JustIn Store Seller</span></span>}
          <p className="mt-2 text-xs text-muted-foreground">Visit the seller page to explore their other products.</p>
        </div>
      </div>
    </div>
  </section>;
}
