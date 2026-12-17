import { useEffect, useMemo, useRef, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, Heart, ImageOff, MessageCircle, Minus, Plus, Share2, ShoppingCart, Star, Store, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { listShopProducts } from '@/lib/shop-products.functions';
import { demoOfferProduct } from '@/lib/shop-products';
import { useStoreState } from '@/components/store-shopping';
import { merchantOffers } from '@/lib/phase-two';
import { findMerchant } from '@/lib/catalog';
import { resolveStoreSellerAvatar, resolveStoreSellerName, useStoreSellerDirectory } from '@/lib/store-seller';
import { merchantAvatar, personAvatar } from '@/lib/default-avatar';
import { usePageOverrides } from '@/components/managed-page-editor';
import { EventAutoCover } from '@/components/event-cover';
import { toast } from 'sonner';
import { useAccount } from '@/components/account-provider';
import { listMyStoreOrders } from '@/lib/store-orders.functions';
import { createShopProductReview, listShopProductReviews } from '@/lib/store-reviews.functions';

export const Route = createFileRoute('/store/$productId')({ component: ProductPage });

function ProductPage() {
  const { productId } = Route.useParams();
  const load = useServerFn(listShopProducts);
  const { data = [], isPending, isError, refetch } = useQuery({ queryKey: ['shop-products'], queryFn: () => load() });
  const listedProduct = data.find(p => p.id === productId);
  const offer = merchantOffers.find(item => (item.id === productId || `demo-offer-${item.id}` === productId) && (item.kind === 'product' || item.kind === 'membership'));
  const product = listedProduct ?? (offer ? demoOfferProduct(offer) : undefined);
  const merchant = offer ? findMerchant(offer.merchantId) : null;
  const sellerDirectory = useStoreSellerDirectory();
  const pageOverrides = usePageOverrides();
  const sellerDisplayName = product ? (merchant?.name || resolveStoreSellerName(product.sellerKey, sellerDirectory)) : '';
  const sellerAvatar = product ? ((merchant ? pageOverrides.get(merchant.id)?.avatar : '') || merchant?.image || resolveStoreSellerAvatar(product.sellerKey, sellerDirectory) || (merchant || /^club-/i.test(product.sellerKey) ? merchantAvatar(merchant?.sport) : personAvatar(product.sellerKey))) : '';
  const { state, addCart, setState, toggleWish } = useStoreState();
  const { user } = useAccount();
  const loadReviews = useServerFn(listShopProductReviews);
  const submitReview = useServerFn(createShopProductReview);
  const loadOrders = useServerFn(listMyStoreOrders);
  const reviewsQuery = useQuery({ queryKey: ['shop-product-reviews', productId], queryFn: () => loadReviews({ data: { productId } }), enabled: !!listedProduct });
  const buyerOrdersQuery = useQuery({ queryKey: ['my-store-orders-for-review', user?.id], queryFn: () => loadOrders(), enabled: !!user && !!listedProduct });
  const [reviewOrderNumber, setReviewOrderNumber] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewBody, setReviewBody] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [activePhoto, setActivePhoto] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [skuOpen, setSkuOpen] = useState(false);
  const [selectedSku, setSelectedSku] = useState('标准款');
  const [activeAnchor, setActiveAnchor] = useState('商品');
  const [showAnchors, setShowAnchors] = useState(false);
  const [detailExpanded, setDetailExpanded] = useState(true);
  const touchStartX = useRef<number | null>(null);
  const cartCount = state.cart.reduce((sum, line) => sum + line.quantity, 0);
  const isWished = !!product && state.wishlist.includes(product.id);
  const photos = product ? (product.photos.length ? product.photos : product.image ? [{ path: 'cover', url: product.image }] : []) : [];
  const related = useMemo(() => product ? data.filter(item => item.id !== listedProduct?.id).slice(0, 8) : [], [data, listedProduct?.id, product?.id]);

  useEffect(() => {
    const onScroll = () => {
      setShowAnchors(window.scrollY > 260);
      const ids = ['product-top', 'product-reviews', 'product-details'];
      const current = [...ids].reverse().find(id => {
        const el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top <= 150 : false;
      });
      setActiveAnchor(current === 'product-details' ? '详情' : current === 'product-reviews' ? '评价' : '商品');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function addSelectedToCart() {
    if (!product) return;
    if (product.stockQuantity === 0) { toast.error('该商品暂时售罄'); return; }
    if (product.stockQuantity !== null && quantity > product.stockQuantity) { toast.error('购买数量超过当前库存'); return; }
    addCart(product.id, quantity);
    toast.success('已加入购物车', { description: product.title + ' × ' + quantity });
  }
  const couponCode = 'JUSTIN20';
  const couponClaimed = state.vouchers.some(v => v.code === couponCode);
  function claimCoupon() {
    if (couponClaimed) {
      toast.info('此 Voucher 已 Redeemed', { description: '可前往 Voucher Wallet 查看' });
      return;
    }
    setState(current => current.vouchers.some(v => v.code === couponCode) ? current : {
      ...current, vouchers: [...current.vouchers, { id: 'justin-store-200-20', title: '满 RM200 减 RM20', code: couponCode, status: 'Redeemed' }],
    });
    toast.success('Voucher 已成功 Redeemed', { description: '满 RM200 减 RM20 · 已保存至 Voucher Wallet' });
  }
  function toggleProductWish() {
    toggleWish(product!.id);
    toast.success(isWished ? '已取消收藏' : '已加入收藏', { description: product!.title });
  }
  async function shareProduct() {
    try {
      if (navigator.share) await navigator.share({ title: product?.title ?? 'JustIn Store', url: window.location.href });
      else { await navigator.clipboard.writeText(window.location.href); toast.success('商品链接已复制'); }
    } catch { /* Share sheet dismissed. */ }
  }
  function movePhoto(direction: number) {
    if (photos.length) setActivePhoto(index => (index + direction + photos.length) % photos.length);
  }
  function jumpTo(anchor: string) {
    const id = anchor === '评价' ? 'product-reviews' : anchor === '详情' ? 'product-details' : 'product-top';
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveAnchor(anchor);
  }

  if (isPending && !offer) return <section className="mx-auto min-h-screen w-full max-w-[1440px] bg-background p-4"><div className="aspect-[3/4] animate-pulse rounded-xl bg-gray-200"/><div className="mt-4 h-28 animate-pulse rounded-xl bg-card"/></section>;
  if (isError && !offer) return <section className="section site-container"><p className="text-destructive">Product details could not be loaded.</p><Button variant="outline" onClick={() => void refetch()}>Try again</Button><div className="mt-4"><Link to="/store">Back to Store</Link></div></section>;

  if (!product) return <section className="section site-container"><h1 className="text-2xl font-bold">Product not found</h1><p className="mt-2 text-muted-foreground">This product may have been removed or is no longer available.</p><Link className="mt-4 inline-flex text-primary" to="/store">Back to Store</Link></section>;

  return <main className="min-h-screen w-full bg-background pb-28 text-foreground">
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur md:px-8">
      <button type="button" onClick={() => { if (window.history.length > 1) window.history.back(); else window.location.assign("/store"); }} aria-label="返回上一页" className="grid h-9 w-9 place-items-center rounded-full"><ArrowLeft size={21}/></button>
      <nav className="flex items-center gap-4 text-sm font-medium">{showAnchors ? (['商品','评价','详情'] as const).map(anchor => <button key={anchor} onClick={() => jumpTo(anchor)} className={activeAnchor === anchor ? 'border-b-2 border-primary py-3 text-primary' : 'py-3 text-muted-foreground'}>{anchor}</button>) : <span>商品详情</span>}</nav>
      <div className="flex items-center gap-1"><Link to="/store" aria-label="购物车" className="relative grid h-9 w-9 place-items-center"><ShoppingCart size={19}/>{cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 text-white">{cartCount > 99 ? '99+' : cartCount}</span>}</Link><button onClick={() => void shareProduct()} aria-label="分享商品" className="grid h-9 w-9 place-items-center"><Share2 size={18}/></button></div>
    </header>

    <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-3 px-4 pb-6 md:px-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(380px,.9fr)] lg:items-start lg:gap-8">
      <section id="product-top" className="scroll-mt-14 lg:row-span-2">
        <div className="relative overflow-hidden bg-card">
          {photos.length ? <img src={photos[activePhoto]?.url ?? photos[0]?.url} alt={product.title} className="aspect-[3/4] w-full touch-pan-y object-cover lg:max-h-[78vh]" onTouchStart={event => { touchStartX.current = event.touches[0]?.clientX ?? null; }} onTouchEnd={event => { if (touchStartX.current === null) return; const delta = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current; if (Math.abs(delta) > 45) movePhoto(delta < 0 ? 1 : -1); touchStartX.current = null; }}/>: <div className="aspect-[3/4] w-full overflow-hidden [&>div]:h-full [&>div]:w-full"><EventAutoCover hero title={product.title} sport={merchant?.sport ?? 'badminton'} label="商品"/></div>}
          {photos.length > 1 && <><button onClick={() => movePhoto(-1)} aria-label="上一张" className="absolute left-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white"><ChevronLeft size={20}/></button><button onClick={() => movePhoto(1)} aria-label="下一张" className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white"><ChevronRight size={20}/></button><div className="absolute bottom-3 right-3 rounded-full bg-black/55 px-3 py-1 text-xs text-white">{activePhoto + 1}/{photos.length}</div><div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">{photos.map((photo,index)=><button key={photo.path} onClick={() => setActivePhoto(index)} aria-label={`第 ${index+1} 张`} className={activePhoto === index ? 'h-1.5 w-4 rounded-full bg-card' : 'h-1.5 w-1.5 rounded-full bg-card/60'}/>)}</div></>}
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-end gap-2"><span className="text-xs font-semibold text-primary">RM</span><strong className="text-[30px] font-extrabold leading-none text-primary">{product.price.toFixed(2)}</strong><span className="mb-0.5 text-xs text-muted-foreground">商家标价</span></div>
        <p className={`text-xs ${product.stockQuantity === 0 ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}>{product.stockQuantity === null ? '库存以商家确认为准' : product.stockQuantity === 0 ? '暂时售罄' : `库存 ${product.stockQuantity} 件`}</p>
        <button type="button" onClick={claimCoupon} disabled={couponClaimed} aria-disabled={couponClaimed} className="flex w-full items-center justify-between rounded-lg bg-secondary px-3 py-2 text-left text-xs text-primary disabled:cursor-not-allowed disabled:opacity-70"><span className="flex items-center gap-2"><Ticket size={15}/>满 RM200 减 RM20 <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] text-white">{couponClaimed ? '已 Redeemed' : '领券'}</span></span><span>{couponClaimed ? '已领取 ✓' : '领取 ›'}</span></button>
        <h1 className="text-[17px] font-bold leading-6">{product.title}</h1>
        <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground"><span className="rounded bg-background px-2 py-1">正品保障</span><span className="rounded bg-background px-2 py-1">商家直发</span><span className="rounded bg-background px-2 py-1">售前咨询</span></div>
      </section>

      <section className="space-y-1 rounded-xl border border-border bg-card px-4 py-2 text-sm">
        <button onClick={() => setSkuOpen(true)} className="flex w-full items-center justify-between py-3 text-left"><span className="text-muted-foreground">已选规格</span><span className="flex items-center gap-2 font-medium">{selectedSku} · {quantity}件 <ChevronRight size={16} className="text-muted-foreground"/></span></button>
        <div className="flex items-center justify-between border-t border-border py-3"><span className="text-muted-foreground">发货物流</span><span className="flex items-center gap-2">商家确认发货时间 <ChevronRight size={16} className="text-muted-foreground"/></span></div>
        <div className="flex items-center justify-between border-t border-border py-3"><span className="text-muted-foreground">服务保障</span><span className="flex items-center gap-2">售后请联系商家 <ChevronRight size={16} className="text-muted-foreground"/></span></div>
      </section>

      <section id="product-reviews" className="scroll-mt-14 space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between"><h2 className="font-bold">评价与买家反馈</h2><span className="text-xs text-muted-foreground">{reviewsQuery.data?.length ?? 0} 条已审核评价</span></div>
        {reviewsQuery.isPending ? <p className="text-sm text-muted-foreground">正在加载评价…</p> : reviewsQuery.isError ? <p className="text-sm text-muted-foreground">评价暂时无法加载。</p> : reviewsQuery.data?.length ? <div className="space-y-3">{reviewsQuery.data.map((review:any)=><article key={review.id} className="border-b border-border pb-3 last:border-0"><div className="flex items-center justify-between"><div className="flex items-center gap-1 text-amber-500">{Array.from({length:5},(_,i)=><Star key={i} size={13} className={i<review.rating?'fill-current':''}/>)}</div><span className="text-[11px] text-muted-foreground">{new Date(review.created_at).toLocaleDateString()}</span></div><p className="mt-2 whitespace-pre-wrap text-sm">{review.body || '买家已完成评分。'}</p><span className="mt-2 inline-flex rounded-full bg-secondary px-2 py-1 text-[10px] text-primary">已购用户评价</span></article>)}</div> : <div className="rounded-lg bg-muted px-3 py-4 text-center"><Star className="mx-auto text-[#D6D6D6]" size={20}/><p className="mt-2 text-sm font-medium">暂时还没有买家评价</p><p className="mt-1 text-xs text-muted-foreground">完成订单并提交评价后，审核通过的内容会显示在这里。</p></div>}
        {user && listedProduct && <div className="space-y-3 rounded-lg border border-border p-3">
          <h3 className="text-sm font-semibold">发表已购评价</h3>
          {(() => {
            const eligible = ((buyerOrdersQuery.data ?? []) as any[]).filter(order => order.status === 'Delivered' && (order.items ?? []).some((item:any) => item.productId === product.id));
            return eligible.length ? <>
              <select aria-label="选择已完成订单" value={reviewOrderNumber} onChange={e=>setReviewOrderNumber(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">选择已完成订单</option>{eligible.map(order=><option key={order.id} value={order.order_number}>{order.order_number}</option>)}</select>
              <div className="flex items-center gap-2"><span className="text-xs text-muted-foreground">评分</span>{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={n+' 星'} onClick={()=>setReviewRating(n)} className={n<=reviewRating?'text-amber-500':'text-muted-foreground'}><Star size={20} className={n<=reviewRating?'fill-current':''}/></button>)}</div>
              <textarea value={reviewBody} onChange={e=>setReviewBody(e.target.value)} maxLength={1200} rows={3} placeholder="分享商品使用体验（选填）" className="w-full rounded-md border bg-background p-3 text-sm"/>
              {reviewError && <p role="alert" className="text-xs text-destructive">{reviewError}</p>}
              <Button size="sm" disabled={!reviewOrderNumber || reviewBusy} onClick={async()=>{setReviewBusy(true);setReviewError('');try{await submitReview({data:{productId:product.id,orderNumber:reviewOrderNumber,rating:reviewRating,body:reviewBody}});setReviewBody('');setReviewOrderNumber('');toast.success('评价已提交，审核通过后会公开显示。');await buyerOrdersQuery.refetch();}catch(e){setReviewError(e instanceof Error?e.message:'评价提交失败。');}finally{setReviewBusy(false);}}}>{reviewBusy?'提交中…':'提交评价'}</Button>
              <p className="text-[11px] text-muted-foreground">仅限已完成订单；评价需审核后公开。</p>
            </> : <p className="text-xs text-muted-foreground">完成该商品订单后，即可在这里发表评价。</p>;
          })()}
        </div>}
        <h3 className="pt-1 text-sm font-semibold">相关种草笔记</h3>
        {related.length ? <div className="flex gap-3 overflow-x-auto pb-1">{related.map(item=><Link key={item.id} to="/store/$productId" params={{productId:item.id}} className="w-[116px] shrink-0"><div className="overflow-hidden rounded-lg bg-muted">{item.image ? <img src={item.image} alt="" className="aspect-[3/4] w-full object-cover"/> : <div className="grid aspect-[3/4] place-items-center p-2 text-center text-xs text-muted-foreground">{item.title}</div>}</div><p className="mt-1 line-clamp-2 text-xs font-medium">{item.title}</p><div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground"><span>JustIn Store</span><span className="flex items-center gap-0.5"><Heart size={10}/>—</span></div></Link>)}</div> : <p className="text-xs text-muted-foreground">暂无相关笔记</p>}
      </section>

      <section className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
        <img src={sellerAvatar} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover"/>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{sellerDisplayName || 'JustIn Store Seller'}</p><p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground"><Star size={12} className="fill-amber-400 text-amber-400"/> 商家主页 · JustIn Store</p></div>
        {merchant ? <Link to="/merchants/$id" params={{id:merchant.id}} className="shrink-0 rounded-full border border-primary px-3 py-2 text-xs font-semibold text-primary">进店逛逛</Link> : <Link to="/members/$id" params={{id:product.sellerKey}} className="shrink-0 rounded-full border border-primary px-3 py-2 text-xs font-semibold text-primary">进店逛逛</Link>}
      </section>

      <section id="product-details" className="scroll-mt-14 space-y-3 rounded-xl border border-border bg-card p-4">
        <button onClick={() => setDetailExpanded(value => !value)} className="flex w-full items-center justify-between"><h2 className="font-bold">商品详情</h2><ChevronDown size={18} className={detailExpanded ? 'rotate-180 transition-transform' : 'transition-transform'}/></button>
        {detailExpanded && <><div className="grid grid-cols-[90px_1fr] gap-y-3 border-y border-border py-4 text-xs"><span className="text-muted-foreground">商品名称</span><span>{product.title}</span><span className="text-muted-foreground">商品价格</span><span>RM {product.price.toFixed(2)}</span><span className="text-muted-foreground">发布者</span><span>{sellerDisplayName || 'JustIn Store Seller'}</span><span className="text-muted-foreground">上架日期</span><span>{listedProduct ? new Date(product.createdAt).toLocaleDateString() : 'Demo 商品'}</span></div><div className="whitespace-pre-wrap break-words text-sm leading-7 text-foreground">{product.description || '商家暂未填写商品介绍。'}</div>{photos.map((photo,index)=><img key={photo.path} src={photo.url} alt={`${product.title} 商品详情图 ${index+1}`} className="w-full rounded-lg object-contain"/>)}</>}
      </section>
      <div className="px-4 py-5 text-center text-[11px] text-muted-foreground">已展示全部商品信息</div>
    </div>

    <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1440px] items-center gap-3 px-4 py-3 md:px-8">
        {merchant ? <Link to="/merchants/$id" params={{id:merchant.id}} className="flex w-12 shrink-0 flex-col items-center gap-0.5 text-[10px] text-muted-foreground"><Store size={19}/>店铺</Link> : <Link to="/members/$id" params={{id:product.sellerKey}} className="flex w-12 shrink-0 flex-col items-center gap-0.5 text-[10px] text-muted-foreground"><Store size={19}/>店铺</Link>}
        <button type="button" onClick={toggleProductWish} aria-pressed={isWished} className={`flex w-12 shrink-0 flex-col items-center gap-0.5 text-[10px] ${isWished ? 'text-primary' : 'text-muted-foreground'}`}><Heart size={20} className={isWished ? 'fill-current' : ''}/>收藏</button>
        <button type="button" onClick={addSelectedToCart} disabled={product.stockQuantity === 0} className="ml-auto min-h-11 flex-1 rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{product.stockQuantity === 0 ? '暂时售罄' : '加入购物车'}</button>
      </div>
    </div>

    <Sheet open={skuOpen} onOpenChange={setSkuOpen}>
      <SheetContent side="bottom" className="mx-auto max-h-[85vh] w-full w-full max-w-[1440px] overflow-y-auto rounded-t-3xl border-0 bg-card px-5 pb-8">
        <SheetHeader className="mb-4 pr-8 text-left"><SheetTitle>选择规格</SheetTitle><SheetDescription>选择商品规格及购买数量</SheetDescription></SheetHeader>
        <div className="flex gap-3 border-b border-border pb-4"><div className="h-20 w-20 overflow-hidden rounded-lg bg-muted">{photos[0] && <img src={photos[0].url} alt="" className="h-full w-full object-cover"/>}</div><div><p className="text-lg font-bold text-primary">RM {product.price.toFixed(2)}</p><p className="mt-1 text-xs text-muted-foreground">已选：{selectedSku}</p></div></div>
        <div className="py-5"><p className="mb-3 text-sm font-semibold">规格</p><div className="flex flex-wrap gap-2">{['标准款','款式 A','款式 B'].map(sku=><button key={sku} onClick={() => setSelectedSku(sku)} className={selectedSku === sku ? 'rounded-lg border border-primary bg-secondary px-4 py-2 text-sm text-primary' : 'rounded-lg bg-background px-4 py-2 text-sm text-foreground'}>{sku}</button>)}</div><p className="mt-2 text-[11px] text-muted-foreground">实际可选规格以商家提供的商品信息为准。</p></div>
        <div className="flex items-center justify-between border-t border-border py-4"><span className="text-sm font-semibold">购买数量</span><div className="flex items-center gap-4"><button aria-label="减少数量" onClick={() => setQuantity(value => Math.max(1,value-1))} className="grid h-8 w-8 place-items-center rounded-full bg-background"><Minus size={15}/></button><span className="min-w-5 text-center text-sm font-semibold">{quantity}</span><button aria-label="增加数量" disabled={product.stockQuantity !== null && quantity >= product.stockQuantity} onClick={() => setQuantity(value => Math.min(99, product.stockQuantity === null ? value + 1 : Math.min(value + 1, product.stockQuantity)))} className="grid h-8 w-8 place-items-center rounded-full bg-background disabled:opacity-40"><Plus size={15}/></button></div></div>
        <Button onClick={() => { setSkuOpen(false); addSelectedToCart(); }} className="h-11 w-full rounded-full bg-primary hover:bg-primary/90">确定</Button>
      </SheetContent>
    </Sheet>
  </main>;
}
