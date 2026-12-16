import { useEffect, useMemo, useRef, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, Heart, ImageOff, MessageCircle, Minus, Plus, Share2, ShoppingCart, Star, Store, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { listShopProducts } from '@/lib/shop-products.functions';
import { useStoreState } from '@/components/store-shopping';
import { merchantOffers } from '@/lib/phase-two';
import { findMerchant } from '@/lib/catalog';
import { resolveStoreSellerName, useStoreSellerDirectory } from '@/lib/store-seller';
import { toast } from 'sonner';

export const Route = createFileRoute('/store/$productId')({ component: ProductPage });

function ProductPage() {
  const { productId } = Route.useParams();
  const load = useServerFn(listShopProducts);
  const { data = [], isPending, isError, refetch } = useQuery({ queryKey: ['shop-products'], queryFn: () => load() });
  const product = data.find(p => p.id === productId);
  const offer = merchantOffers.find(item => item.id === productId && (item.kind === 'product' || item.kind === 'membership'));
  const merchant = offer ? findMerchant(offer.merchantId) : null;
  const sellerDirectory = useStoreSellerDirectory();
  const sellerDisplayName = product ? resolveStoreSellerName(product.sellerKey, sellerDirectory) : '';
  const { state, addCart, setState } = useStoreState();
  const [activePhoto, setActivePhoto] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [skuOpen, setSkuOpen] = useState(false);
  const [selectedSku, setSelectedSku] = useState('标准款');
  const [activeAnchor, setActiveAnchor] = useState('商品');
  const [showAnchors, setShowAnchors] = useState(false);
  const [detailExpanded, setDetailExpanded] = useState(true);
  const touchStartX = useRef<number | null>(null);
  const cartCount = state.cart.reduce((sum, line) => sum + line.quantity, 0);
  const photos = product ? (product.photos.length ? product.photos : product.image ? [{ path: 'cover', url: product.image }] : []) : [];
  const related = useMemo(() => product ? data.filter(item => item.id !== product.id).slice(0, 8) : [], [data, product?.id]);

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
    addCart(product.id, quantity);
    toast.success('已加入购物车', { description: product.title + ' × ' + quantity });
  }
  function claimCoupon() {
    const code = 'JUSTIN20';
    setState(current => current.vouchers.some(v => v.code === code) ? current : {
      ...current, vouchers: [...current.vouchers, { id: 'justin-store-200-20', title: '满 RM200 减 RM20', code, status: 'Available' }],
    });
    toast.success('优惠券已领取', { description: '满 RM200 减 RM20 · 可在优惠券页面查看' });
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

  if (isPending && !offer) return <section className="mx-auto min-h-screen max-w-[430px] bg-[#F6F7F9] p-4"><div className="aspect-[3/4] animate-pulse rounded-xl bg-gray-200"/><div className="mt-4 h-28 animate-pulse rounded-xl bg-white"/></section>;
  if (isError && !offer) return <section className="section site-container"><p className="text-destructive">Product details could not be loaded.</p><Button variant="outline" onClick={() => void refetch()}>Try again</Button><div className="mt-4"><Link to="/store">Back to Store</Link></div></section>;
  if (!product && offer) return <section className="section site-container"><Link to="/store" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft size={16}/>Back to Store</Link><div className="grid items-start gap-8 md:grid-cols-2"><div className="overflow-hidden rounded-2xl border bg-muted">{offer.image ? <img src={offer.image} alt={offer.title} className="aspect-square w-full object-cover"/> : <div className="grid aspect-square place-items-center p-8 text-center"><span className="section-label">JUSTIN STORE</span><h2 className="mt-3 text-3xl font-bold">{offer.title}</h2></div>}</div><div className="space-y-5"><p className="section-label">JUSTIN STORE · {offer.kind === 'membership' ? 'MEMBERSHIP' : 'CLUB PRODUCT'}</p><h1 className="text-3xl font-bold">{offer.title}</h1><p className="text-2xl font-bold">RM {offer.price.toFixed(2)}</p><p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{offer.description}</p>{merchant && <div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">PROVIDED BY</p><Link to="/merchants/$id" params={{id:merchant.id}} className="font-semibold text-primary">{merchant.name} ↗</Link></div>}<p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">This is a club catalogue offer. The merchant must publish it as a real Store product before Add to Cart and seller order tracking can be enabled. No payment or membership is activated from this preview.</p></div></div></section>;
  if (!product) return <section className="section site-container"><h1 className="text-2xl font-bold">Product not found</h1><p className="mt-2 text-muted-foreground">This product may have been removed or is no longer available.</p><Link className="mt-4 inline-flex text-primary" to="/store">Back to Store</Link></section>;

  return <main className="min-h-screen bg-[#F6F7F9] pb-24 text-[#1A1A1A]">
    <header className="sticky top-0 z-40 mx-auto flex h-12 max-w-[430px] items-center justify-between bg-white/95 px-3 backdrop-blur">
      <Link to="/store" aria-label="返回商城" className="grid h-9 w-9 place-items-center rounded-full"><ArrowLeft size={21}/></Link>
      <nav className="flex items-center gap-4 text-sm font-medium">{showAnchors ? (['商品','评价','详情'] as const).map(anchor => <button key={anchor} onClick={() => jumpTo(anchor)} className={activeAnchor === anchor ? 'border-b-2 border-[#FF2442] py-3 text-[#FF2442]' : 'py-3 text-[#8C8C8C]'}>{anchor}</button>) : <span>商品详情</span>}</nav>
      <div className="flex items-center gap-1"><Link to="/store" aria-label="购物车" className="relative grid h-9 w-9 place-items-center"><ShoppingCart size={19}/>{cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-[#FF2442] px-1 text-center text-[10px] leading-4 text-white">{cartCount > 99 ? '99+' : cartCount}</span>}</Link><button onClick={() => void shareProduct()} aria-label="分享商品" className="grid h-9 w-9 place-items-center"><Share2 size={18}/></button></div>
    </header>

    <div className="mx-auto max-w-[430px] space-y-2">
      <section id="product-top" className="scroll-mt-14">
        <div className="relative overflow-hidden bg-white">
          {photos.length ? <img src={photos[activePhoto]?.url ?? photos[0].url} alt={product.title} className="aspect-[3/4] w-full touch-pan-y object-cover" onTouchStart={event => { touchStartX.current = event.touches[0]?.clientX ?? null; }} onTouchEnd={event => { if (touchStartX.current === null) return; const delta = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current; if (Math.abs(delta) > 45) movePhoto(delta < 0 ? 1 : -1); touchStartX.current = null; }}/>: <div className="grid aspect-[3/4] place-items-center bg-gray-100 text-[#8C8C8C]"><ImageOff size={42}/><span className="mt-2 text-sm">暂无商品图片</span></div>}
          {photos.length > 1 && <><button onClick={() => movePhoto(-1)} aria-label="上一张" className="absolute left-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white"><ChevronLeft size={20}/></button><button onClick={() => movePhoto(1)} aria-label="下一张" className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white"><ChevronRight size={20}/></button><div className="absolute bottom-3 right-3 rounded-full bg-black/55 px-3 py-1 text-xs text-white">{activePhoto + 1}/{photos.length}</div><div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">{photos.map((photo,index)=><button key={photo.path} onClick={() => setActivePhoto(index)} aria-label={`第 ${index+1} 张`} className={activePhoto === index ? 'h-1.5 w-4 rounded-full bg-white' : 'h-1.5 w-1.5 rounded-full bg-white/60'}/>)}</div></>}
        </div>
      </section>

      <section className="space-y-3 rounded-b-xl bg-white p-4">
        <div className="flex items-end gap-2"><span className="text-xs font-semibold text-[#FF2442]">RM</span><strong className="text-[30px] font-extrabold leading-none text-[#FF2442]">{product.price.toFixed(2)}</strong><span className="mb-0.5 text-xs text-[#8C8C8C]">商家标价</span></div>
        <button onClick={claimCoupon} className="flex w-full items-center justify-between rounded-lg bg-[#FFF0F2] px-3 py-2 text-left text-xs text-[#FF2442]"><span className="flex items-center gap-2"><Ticket size={15}/>满 RM200 减 RM20 <span className="rounded bg-[#FF2442] px-1.5 py-0.5 text-[10px] text-white">领券</span></span><span>领取 ›</span></button>
        <h1 className="text-[17px] font-bold leading-6">{product.title}</h1>
        <div className="flex flex-wrap gap-2 text-[11px] text-[#8C8C8C]"><span className="rounded bg-[#F6F7F9] px-2 py-1">正品保障</span><span className="rounded bg-[#F6F7F9] px-2 py-1">商家直发</span><span className="rounded bg-[#F6F7F9] px-2 py-1">售前咨询</span></div>
      </section>

      <section className="space-y-1 rounded-xl bg-white px-4 py-2 text-sm">
        <button onClick={() => setSkuOpen(true)} className="flex w-full items-center justify-between py-3 text-left"><span className="text-[#8C8C8C]">已选规格</span><span className="flex items-center gap-2 font-medium">{selectedSku} · {quantity}件 <ChevronRight size={16} className="text-[#8C8C8C]"/></span></button>
        <div className="flex items-center justify-between border-t border-gray-100 py-3"><span className="text-[#8C8C8C]">发货物流</span><span className="flex items-center gap-2">商家确认发货时间 <ChevronRight size={16} className="text-[#8C8C8C]"/></span></div>
        <div className="flex items-center justify-between border-t border-gray-100 py-3"><span className="text-[#8C8C8C]">服务保障</span><span className="flex items-center gap-2">售后请联系商家 <ChevronRight size={16} className="text-[#8C8C8C]"/></span></div>
      </section>

      <section id="product-reviews" className="scroll-mt-14 space-y-3 rounded-xl bg-white p-4">
        <div className="flex items-center justify-between"><h2 className="font-bold">评价与买家反馈</h2><span className="text-xs text-[#8C8C8C]">评价内容</span></div>
        <div className="flex gap-2 overflow-x-auto pb-1 text-xs"><span className="shrink-0 rounded-full bg-[#FFF0F2] px-3 py-1.5 text-[#FF2442]">全部评价</span><span className="shrink-0 rounded-full bg-[#F6F7F9] px-3 py-1.5 text-[#666]">有图</span><span className="shrink-0 rounded-full bg-[#F6F7F9] px-3 py-1.5 text-[#666]">最新</span></div>
        <div className="rounded-lg bg-[#F8F8F8] px-3 py-4 text-center"><Star className="mx-auto text-[#D6D6D6]" size={20}/><p className="mt-2 text-sm font-medium">暂时还没有买家评价</p><p className="mt-1 text-xs text-[#8C8C8C]">购买并完成订单后，评价会显示在这里。</p></div>
        <h3 className="pt-1 text-sm font-semibold">相关种草笔记</h3>
        {related.length ? <div className="flex gap-3 overflow-x-auto pb-1">{related.map(item=><Link key={item.id} to="/store/$productId" params={{productId:item.id}} className="w-[116px] shrink-0"><div className="overflow-hidden rounded-lg bg-gray-100">{item.image ? <img src={item.image} alt="" className="aspect-[3/4] w-full object-cover"/> : <div className="grid aspect-[3/4] place-items-center p-2 text-center text-xs text-[#8C8C8C]">{item.title}</div>}</div><p className="mt-1 line-clamp-2 text-xs font-medium">{item.title}</p><div className="mt-1 flex items-center justify-between text-[10px] text-[#8C8C8C]"><span>JustIn Store</span><span className="flex items-center gap-0.5"><Heart size={10}/>—</span></div></Link>)}</div> : <p className="text-xs text-[#8C8C8C]">暂无相关笔记</p>}
      </section>

      <section className="flex items-center gap-3 rounded-xl bg-white p-4">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#FFF0F2] text-[#FF2442]"><Store size={22}/></div>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{sellerDisplayName || 'JustIn Store Seller'}</p><p className="mt-1 flex items-center gap-1 text-[11px] text-[#8C8C8C]"><Star size={12} className="fill-amber-400 text-amber-400"/> 商家主页 · JustIn Store</p></div>
        <Link to="/members/$id" params={{id:product.sellerKey}} className="shrink-0 rounded-full border border-[#FF2442] px-3 py-2 text-xs font-semibold text-[#FF2442]">进店逛逛</Link>
      </section>

      <section id="product-details" className="scroll-mt-14 space-y-3 rounded-xl bg-white p-4">
        <button onClick={() => setDetailExpanded(value => !value)} className="flex w-full items-center justify-between"><h2 className="font-bold">商品详情</h2><ChevronDown size={18} className={detailExpanded ? 'rotate-180 transition-transform' : 'transition-transform'}/></button>
        {detailExpanded && <><div className="grid grid-cols-[90px_1fr] gap-y-3 border-y border-gray-100 py-4 text-xs"><span className="text-[#8C8C8C]">商品名称</span><span>{product.title}</span><span className="text-[#8C8C8C]">商品价格</span><span>RM {product.price.toFixed(2)}</span><span className="text-[#8C8C8C]">发布者</span><span>{sellerDisplayName || 'JustIn Store Seller'}</span><span className="text-[#8C8C8C]">上架日期</span><span>{new Date(product.createdAt).toLocaleDateString()}</span></div><div className="whitespace-pre-wrap break-words text-sm leading-7 text-[#555]">{product.description || '商家暂未填写商品介绍。'}</div>{photos.map((photo,index)=><img key={photo.path} src={photo.url} alt={`${product.title} 商品详情图 ${index+1}`} className="w-full rounded-lg object-contain"/>)}</>}
      </section>
      <div className="px-4 py-5 text-center text-[11px] text-[#A0A0A0]">已展示全部商品信息</div>
    </div>

    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-[430px] items-center gap-2 px-3 py-2">
        <Link to="/members/$id" params={{id:product.sellerKey}} className="flex w-12 flex-col items-center gap-0.5 text-[10px] text-[#666]"><Store size={19}/>店铺</Link>
        <button onClick={() => toast('客服入口', { description: '请通过店铺页面联系商家。' })} className="flex w-12 flex-col items-center gap-0.5 text-[10px] text-[#666]"><MessageCircle size={19}/>客服</button>
        <Link to="/store" className="relative flex w-12 flex-col items-center gap-0.5 text-[10px] text-[#666]"><ShoppingCart size={19}/>购物车{cartCount > 0 && <span className="absolute right-1 top-[-5px] rounded-full bg-[#FF2442] px-1 text-[9px] text-white">{cartCount}</span>}</Link>
        <div className="ml-auto flex flex-1 gap-2"><button onClick={addSelectedToCart} className="flex-1 rounded-full bg-[#FFE6EA] px-2 py-3 text-xs font-bold text-[#FF2442]">加入购物车</button><button onClick={addSelectedToCart} className="flex-1 rounded-full bg-[#FF2442] px-2 py-3 text-xs font-bold text-white">立即购买</button></div>
      </div>
    </div>

    <Sheet open={skuOpen} onOpenChange={setSkuOpen}>
      <SheetContent side="bottom" className="mx-auto max-h-[85vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl border-0 bg-white px-5 pb-8">
        <SheetHeader className="mb-4 pr-8 text-left"><SheetTitle>选择规格</SheetTitle><SheetDescription>选择商品规格及购买数量</SheetDescription></SheetHeader>
        <div className="flex gap-3 border-b border-gray-100 pb-4"><div className="h-20 w-20 overflow-hidden rounded-lg bg-gray-100">{photos[0] && <img src={photos[0].url} alt="" className="h-full w-full object-cover"/>}</div><div><p className="text-lg font-bold text-[#FF2442]">RM {product.price.toFixed(2)}</p><p className="mt-1 text-xs text-[#8C8C8C]">已选：{selectedSku}</p></div></div>
        <div className="py-5"><p className="mb-3 text-sm font-semibold">规格</p><div className="flex flex-wrap gap-2">{['标准款','款式 A','款式 B'].map(sku=><button key={sku} onClick={() => setSelectedSku(sku)} className={selectedSku === sku ? 'rounded-lg border border-[#FF2442] bg-[#FFF0F2] px-4 py-2 text-sm text-[#FF2442]' : 'rounded-lg bg-[#F6F7F9] px-4 py-2 text-sm text-[#555]'}>{sku}</button>)}</div><p className="mt-2 text-[11px] text-[#999]">实际可选规格以商家提供的商品信息为准。</p></div>
        <div className="flex items-center justify-between border-t border-gray-100 py-4"><span className="text-sm font-semibold">购买数量</span><div className="flex items-center gap-4"><button aria-label="减少数量" onClick={() => setQuantity(value => Math.max(1,value-1))} className="grid h-8 w-8 place-items-center rounded-full bg-[#F6F7F9]"><Minus size={15}/></button><span className="min-w-5 text-center text-sm font-semibold">{quantity}</span><button aria-label="增加数量" onClick={() => setQuantity(value => Math.min(99,value+1))} className="grid h-8 w-8 place-items-center rounded-full bg-[#F6F7F9]"><Plus size={15}/></button></div></div>
        <Button onClick={() => { setSkuOpen(false); addSelectedToCart(); }} className="h-11 w-full rounded-full bg-[#FF2442] hover:bg-[#E91E3D]">确定</Button>
      </SheetContent>
    </Sheet>
  </main>;
}
