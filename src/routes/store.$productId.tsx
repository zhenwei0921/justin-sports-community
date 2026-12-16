import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { listShopProducts } from '@/lib/shop-products.functions';
import { StoreProductActions } from '@/components/store-shopping';

export const Route = createFileRoute('/store/$productId')({ component: ProductPage });
function ProductPage() {
  const { productId } = Route.useParams();
  const load = useServerFn(listShopProducts);
  const { data = [], isPending } = useQuery({ queryKey: ['shop-products'], queryFn: () => load() });
  const product = data.find(p => p.id === productId);
  if (isPending) return <section className="section site-container"><p>Loading product…</p></section>;
  if (!product) return <section className="section site-container"><h1>Product not found</h1><Link to="/store">Back to Store</Link></section>;
  return <section className="section site-container">
    <Link to="/store" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-6"><ArrowLeft size={16}/>Back to Store</Link>
    <div className="grid gap-8 md:grid-cols-2">
      <div className="space-y-3">{product.photos.length ? product.photos.map((photo,i)=><img key={photo.path} src={photo.url} alt={product.title+' '+(i+1)} className="w-full rounded-2xl object-cover"/>) : <img src={product.image} alt={product.title} className="w-full rounded-2xl object-cover"/>}</div>
      <div className="space-y-5 md:sticky md:top-24 md:self-start">
        <p className="section-label">JUSTIN STORE · PRODUCT</p>
        <h1 className="text-3xl md:text-4xl font-bold">{product.title}</h1>
        <p className="text-2xl font-semibold">RM {product.price.toFixed(2)}</p>
        <p className="text-muted-foreground whitespace-pre-wrap">{product.description || 'No product description provided.'}</p>
        <div className="border-t border-b py-5"><p className="text-sm text-muted-foreground">Seller</p><Link to="/members/$id" params={{id:product.sellerKey}} className="inline-flex items-center gap-2 font-semibold"><Store size={17}/>{product.sellerKey}<span aria-hidden>↗</span></Link><p className="text-xs text-muted-foreground mt-1">View seller profile and their Products tab.</p></div>
        <StoreProductActions product={product}/>
        <p className="text-xs text-muted-foreground">Checkout and payment processing are not yet connected. Add to cart and wishlist are saved on this device.</p>
      </div>
    </div>
  </section>;
}
