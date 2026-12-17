import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { useAccount } from '@/components/account-provider';
import { loadStoreAccount, saveStoreAccount } from '@/lib/store-account.functions';
import { Link } from '@tanstack/react-router';
import { Heart, ShoppingCart, Package, PackageCheck, Ticket, MapPin, Trash2, Minus, Plus, RefreshCw, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { demoOfferProduct, type ShopProduct } from '@/lib/shop-products';
import { findMerchant } from '@/lib/catalog';
import { merchantOffers } from '@/lib/phase-two';
import { merchantAvatar } from '@/lib/default-avatar';
import { EventAutoCover } from '@/components/event-cover';
import { listMemberClubs } from '@/lib/member-clubs.functions';
import { listShopProducts } from '@/lib/shop-products.functions';
import { listMyShopProducts } from '@/lib/shop-products.functions';
import { AddProduct, ManageProduct } from '@/components/add-product';

type CartLine = { productId: string; quantity: number };
type Address = { id: string; name: string; phone: string; address: string; city: string; postcode: string; isDefault: boolean };
type OrderAddress = Omit<Address, 'id' | 'isDefault'> & { id?: string; isDefault?: boolean };
type Order = { id: string; createdAt: string; items: CartLine[]; total: number; status: string; deliveryAddress?: OrderAddress | null; itemSnapshots?: { productId: string; title: string; image: string; price: number; quantity: number }[]; trackingNumber?: string | null };
type StoreState = { cart: CartLine[]; wishlist: string[]; addresses: Address[]; vouchers: { id: string; title: string; code: string; status: string }[]; orders: Order[] };
const KEY = 'justin-store-v2';
const guestStorageKey = `${KEY}:guest`;
const accountStorageKey = (userId: string) => `${KEY}:${userId}`;
const ORDER_STAGES = ['Pending payment', 'Paid', 'Processing', 'Shipped', 'Delivered'] as const;
const empty: StoreState = { cart: [], wishlist: [], addresses: [], vouchers: [], orders: [] };
function read(key = KEY): StoreState {
  try {
    const raw = localStorage.getItem(key) ?? (key === KEY ? null : localStorage.getItem(KEY));
    const value = raw ? JSON.parse(raw) : null;
    return value && typeof value === 'object' ? { ...empty, ...value } : empty;
  } catch { return empty; }
}
function mergeStoreStates(...states: StoreState[]): StoreState {
  const cart = new Map<string, number>();
  const wishlist = new Set<string>();
  const addresses = new Map<string, Address>();
  const vouchers = new Map<string, StoreState['vouchers'][number]>();
  const orders = new Map<string, Order>();
  for (const state of states) {
    for (const line of state.cart ?? []) cart.set(line.productId, Math.max(cart.get(line.productId) ?? 0, line.quantity));
    for (const id of state.wishlist ?? []) wishlist.add(id);
    for (const item of state.addresses ?? []) addresses.set(item.id, item);
    for (const item of state.vouchers ?? []) vouchers.set(item.code || item.id, item);
    for (const item of state.orders ?? []) orders.set(item.id, item);
  }
  return {
    cart: [...cart].map(([productId, quantity]) => ({ productId, quantity: Math.min(99, quantity) })),
    wishlist: [...wishlist],
    addresses: [...addresses.values()],
    vouchers: [...vouchers.values()],
    orders: [...orders.values()].sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0,200),
  };
}
const STORE_EVENT = 'justin-store-state-change';
function publish(next: StoreState, key: string) {
  try { localStorage.setItem(key, JSON.stringify(next)); window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: next })); } catch { /* storage may be unavailable */ }
}
export function useStoreState() {
  const [state, setLocalState] = useState<StoreState>(empty);
  const [ready, setReady] = useState(false);
  const { user } = useAccount();
  const loadRemote = useServerFn(loadStoreAccount);
  const saveRemote = useServerFn(saveStoreAccount);
  useEffect(() => {
    const sync = (event: Event) => {
      const next = (event as CustomEvent<StoreState>).detail;
      if (next) setLocalState(next);
    };
    window.addEventListener(STORE_EVENT, sync);
    setLocalState(read(user ? accountStorageKey(user.id) : guestStorageKey));
    setReady(true);
    return () => window.removeEventListener(STORE_EVENT, sync);
  }, []);
  useEffect(() => {
    let alive = true;
    if (!user) {
      setLocalState(read(guestStorageKey));
      return () => { alive = false; };
    }
    const localAccount = read(accountStorageKey(user.id));
    const guest = read(guestStorageKey);
    const legacy = read(KEY);
    void loadRemote().then(async remote => {
      if (!alive) return;
      const next = mergeStoreStates(guest, localAccount, legacy, { ...empty, ...remote, orders: remote.orders.map(order => {
        const { itemSnapshots, ...withoutSnapshots } = order;
        return {
          ...withoutSnapshots,
          deliveryAddress: order.deliveryAddress ? {
            name: order.deliveryAddress.name,
            phone: order.deliveryAddress.phone,
            address: order.deliveryAddress.address,
            city: order.deliveryAddress.city,
            postcode: order.deliveryAddress.postcode,
            ...(order.deliveryAddress.id !== undefined ? { id: order.deliveryAddress.id } : {}),
            ...(order.deliveryAddress.isDefault !== undefined ? { isDefault: order.deliveryAddress.isDefault } : {}),
          } : null,
          ...(itemSnapshots !== undefined ? { itemSnapshots } : {}),
          trackingNumber: order.trackingNumber ?? null,
        };
      }) });
      setLocalState(next);
      publish(next, accountStorageKey(user.id));
      try {
        await saveRemote({ data: next });
        localStorage.removeItem(guestStorageKey);
        localStorage.removeItem(KEY);
      } catch { /* Keep merged local data; retry on the next shopping change. */ }
    }).catch(() => {
      if (!alive) return;
      const next = mergeStoreStates(guest, localAccount, legacy);
      setLocalState(next);
      publish(next, accountStorageKey(user.id));
    });
    return () => { alive = false; };
  }, [user?.id, loadRemote, saveRemote]);
  const commit = (update: (current: StoreState) => StoreState) => {
    setLocalState(current => {
      const next = update(current);
      publish(next, user ? accountStorageKey(user.id) : guestStorageKey);
      if (user) void saveRemote({ data: next }).catch(() => undefined);
      return next;
    });
  };
  const setState = (update: StoreState | ((current: StoreState) => StoreState)) => {
    commit(current => typeof update === 'function' ? (update as (current: StoreState) => StoreState)(current) : update);
  };
  const toggleWish = (id: string) => commit(s => ({ ...s, wishlist: s.wishlist.includes(id) ? s.wishlist.filter(x => x !== id) : [...s.wishlist, id] }));
  const addCart = (id: string, qty = 1) => commit(s => ({ ...s, cart: s.cart.some(x => x.productId === id) ? s.cart.map(x => x.productId === id ? { ...x, quantity: Math.min(99, x.quantity + qty) } : x) : [...s.cart, { productId: id, quantity: qty }] }));
  const setQty = (id: string, quantity: number) => commit(s => ({ ...s, cart: quantity < 1 ? s.cart.filter(x => x.productId !== id) : s.cart.map(x => x.productId === id ? { ...x, quantity: Math.min(99, quantity) } : x) }));
  return { state, setState, toggleWish, addCart, setQty, ready };
}
export function StoreProductActions({ product, compact = false, quantity = 1 }: { product: ShopProduct; compact?: boolean; quantity?: number }) {
  const { state, toggleWish, addCart } = useStoreState();
  const [added, setAdded] = useState(false);
  const wished = state.wishlist.includes(product.id);
  function handleWish() {
    toggleWish(product.id);
    toast.success(wished ? '已取消收藏' : '已加入收藏', { description: product.title });
  }
  function handleAdd() {
    if (product.stockQuantity === 0) {
      toast.error('该商品暂时售罄');
      return;
    }
    addCart(product.id, quantity);
    setAdded(true);
    toast.success('已加入购物车', { description: product.title + ' × ' + quantity });
    window.setTimeout(() => setAdded(false), 2200);
  }
  return <div className="flex flex-wrap gap-2">
    <Button size={compact ? 'sm' : 'default'} variant="outline" aria-label="Add to wishlist" aria-pressed={wished} onClick={handleWish}><Heart className={wished ? 'fill-current text-red-500' : ''} />{wished ? 'Saved' : 'Wishlist'}</Button>
    <Button size={compact ? 'sm' : 'default'} className={compact ? '' : 'flex-1'} onClick={handleAdd} disabled={product.stockQuantity === 0}><ShoppingCart />{product.stockQuantity === 0 ? 'Sold out' : added ? 'Added to cart' : 'Add to cart'}{!compact && quantity > 1 ? ` · ${quantity}` : ''}</Button>
  </div>;
}
import { cancelMyStoreOrder, createStoreOrders, listMySellerOrders, listMyStoreOrders, updateSellerStoreOrder } from '@/lib/store-orders.functions';
import { createStripeStoreCheckout } from '@/lib/store-stripe.functions';
import { requestStoreOrderRefund } from '@/lib/store-refund.functions';
import { listMyStoreNotifications, markMyStoreNotificationRead } from '@/lib/store-notifications.functions';


/** Which sellers the active identity may see: itself, the clubs it owns, and (for JustIn Sports) the official merchants. */
function useSellerScope() {
  const { user, actor } = useAccount();
  const clubs = useQuery({ queryKey: ['member-clubs'], queryFn: () => listMemberClubs(), enabled: !!user });
  const owned = new Set((clubs.data ?? []).filter(c => c.ownerId === user?.id && (c.ownerKey || c.ownerId) === actor).map(c => c.id));
  const inScope = (sellerKey: string) => sellerKey === actor || owned.has(sellerKey) || (actor === 'justin-sports' && !!findMerchant(sellerKey)?.official);
  return { actor, inScope, nameOf: (key: string) => key === actor ? (actor === 'justin-sports' ? 'JustIn Sports' : '') : findMerchant(key)?.name ?? (clubs.data ?? []).find(c => c.id === key)?.name ?? key };
}
type SellerOrderRow = { id:string; order_number:string; buyer_id:string; items:{productId:string;title:string;price:number;quantity:number;imagePath?:string}[]; delivery_address:{name:string;phone:string;address:string;city:string;postcode:string}; subtotal:number; status:string; tracking_number:string|null; created_at:string };
function SellerOrdersPanel() {
  const { user } = useAccount();
  const loadOrders = useServerFn(listMySellerOrders);
  const updateOrder = useServerFn(updateSellerStoreOrder);
  const [orders,setOrders] = useState<SellerOrderRow[]>([]);
  const scope = useSellerScope();
  const allProducts = useQuery({ queryKey: ['shop-products'], queryFn: () => listShopProducts() });
  const productSeller = new Map((allProducts.data ?? []).map(p => [p.id, p.sellerKey]));
  const productImage = new Map((allProducts.data ?? []).map(p => [p.id, p.image]));
  const visibleOrders = orders.filter(o => o.items.some(i => { const key = productSeller.get(i.productId); return !!key && scope.inScope(key); }));
  const revenueOrders = visibleOrders.filter(o => ['Paid','Processing','Shipped','Delivered'].includes(o.status));
  const salesTotal = revenueOrders.reduce((sum, order) => sum + Number(order.subtotal || 0), 0);
  const fulfilmentQueue = visibleOrders.filter(o => ['Paid','Processing'].includes(o.status)).length;
  const deliveredCount = visibleOrders.filter(o => o.status === 'Delivered').length;
  const productPerformance = new Map<string, { title: string; quantity: number; revenue: number }>();
  for (const order of revenueOrders) for (const item of order.items) {
    const current = productPerformance.get(item.productId) ?? { title: item.title, quantity: 0, revenue: 0 };
    current.quantity += item.quantity;
    current.revenue += item.price * item.quantity;
    productPerformance.set(item.productId, current);
  }
  const topProducts = [...productPerformance.values()].sort((a,b) => b.quantity-a.quantity).slice(0,3);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [busyId,setBusyId] = useState<string|null>(null);
  const [tracking,setTracking] = useState<Record<string,string>>({});
  async function refresh() {
    if (!user) { setLoading(false); return; }
    setLoading(true); setError('');
    try { setOrders(await loadOrders() as SellerOrderRow[]); }
    catch(e) { setError(e instanceof Error ? e.message : 'Seller orders could not be loaded.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, [user?.id]);
  async function changeStatus(order:SellerOrderRow,status:'Processing'|'Shipped'|'Delivered'|'Cancelled') {
    setBusyId(order.id); setError('');
    try {
      await updateOrder({ data:{ orderId:order.id,status,...(status==='Shipped'?{trackingNumber:tracking[order.id]??''}:{}) } });
      await refresh();
    } catch(e) { setError(e instanceof Error ? e.message : 'Order update failed.'); }
    finally { setBusyId(null); }
  }
  if (!user) return <div className="rounded-xl border p-4 text-sm text-muted-foreground">Sign in with the seller account that listed the products to manage incoming orders.</div>;
  return <div className="space-y-4">
    <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold">Seller order management</h2><p className="text-sm text-muted-foreground">Orders for products listed by your signed-in account.</p></div><Button size="sm" variant="outline" onClick={()=>void refresh()} disabled={loading}><RefreshCw size={15}/>Refresh</Button></div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">已付款销售额</p><p className="mt-1 text-xl font-bold">RM {salesTotal.toFixed(2)}</p></div>
      <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">有效订单</p><p className="mt-1 text-xl font-bold">{revenueOrders.length}</p></div>
      <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">待处理订单</p><p className="mt-1 text-xl font-bold">{fulfilmentQueue}</p></div>
      <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">已送达订单</p><p className="mt-1 text-xl font-bold">{deliveredCount}</p></div>
    </div>
    {topProducts.length > 0 && <section className="rounded-xl border p-3"><h3 className="text-sm font-semibold">热销商品</h3><div className="mt-2 space-y-2">{topProducts.map((item,index)=><div key={item.title+'-'+index} className="flex items-center justify-between gap-3 text-sm"><span className="min-w-0 truncate">{index+1}. {item.title} · {item.quantity} 件</span><b className="shrink-0">RM {item.revenue.toFixed(2)}</b></div>)}</div></section>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    {loading || allProducts.isPending?<p className="text-sm text-muted-foreground">Loading seller orders…</p>:!visibleOrders.length?<p className="rounded-xl border p-4 text-sm text-muted-foreground">No orders have been placed for this identity's products yet.</p>:visibleOrders.map(order=><article key={order.id} className="rounded-xl border p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><b>{order.order_number}</b><p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString()}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs">{order.status}</span></div>
      <div className="space-y-2">{order.items.map((item,index)=><div key={item.productId+'-'+index} className="flex justify-between gap-3 text-sm"><span className="flex min-w-0 items-center gap-2"><img src={productImage.get(item.productId) || merchantAvatar('badminton')} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover"/><span className="min-w-0">{item.title} × {item.quantity}</span></span><b>RM {(item.price*item.quantity).toFixed(2)}</b></div>)}</div>
      <div className="border-t pt-3 text-sm"><b>Deliver to</b><p>{order.delivery_address.name} · {order.delivery_address.phone}</p><p>{order.delivery_address.address}, {order.delivery_address.city} {order.delivery_address.postcode}</p></div>
      <div className="flex flex-wrap items-center justify-between gap-3"><b>RM {Number(order.subtotal).toFixed(2)}</b><div className="flex flex-wrap gap-2">
        {order.status==='Paid'&&<><Button size="sm" onClick={()=>void changeStatus(order,'Processing')} disabled={busyId===order.id}>Confirm & prepare</Button><Button size="sm" variant="outline" onClick={()=>void changeStatus(order,'Cancelled')} disabled={busyId===order.id}>Cancel</Button></>}
        {order.status==='Processing'&&<><input aria-label="Tracking number" placeholder="Tracking number (optional)" className="h-9 w-44 rounded-md border bg-background px-2 text-sm" value={tracking[order.id]??order.tracking_number??''} onChange={e=>setTracking(s=>({...s,[order.id]:e.target.value}))}/><Button size="sm" onClick={()=>void changeStatus(order,'Shipped')} disabled={busyId===order.id}>Mark shipped</Button></>}
        {order.status==='Shipped'&&<Button size="sm" onClick={()=>void changeStatus(order,'Delivered')} disabled={busyId===order.id}>Mark delivered</Button>}
      </div></div>
      {order.tracking_number&&<p className="text-xs text-muted-foreground">Tracking: {order.tracking_number}</p>}
    </article>)}
    <p className="text-xs text-muted-foreground">Only Stripe-confirmed paid orders can be accepted for preparation.</p>
  </div>;
}

export function StoreAccountPanel({ products, initialTab = 'cart', focusOrderId }: { products: ShopProduct[]; initialTab?: 'orders'|'cart'|'vouchers'|'addresses'|'wishlist'|'sellerOrders'|'myProducts'|'notifications'; focusOrderId?: string }) {
  const { state, setState, setQty } = useStoreState();
  const { user, actor, account } = useAccount();
  const loadNotifications = useServerFn(listMyStoreNotifications);
  const markNotificationRead = useServerFn(markMyStoreNotificationRead);
  const notificationsQuery = useQuery({ queryKey: ['store-notifications', 'seller', user?.id], queryFn: () => loadNotifications({ data: { audience: 'seller' } }), enabled: initialTab === 'notifications' && !!user });
  const loadMyProducts = useServerFn(listMyShopProducts);
  const myProductsQuery = useQuery({ queryKey: ['my-shop-products', user?.id], queryFn: () => loadMyProducts(), enabled: initialTab === 'myProducts' && !!user, staleTime: 0, refetchOnMount: 'always' });
  const scope = useSellerScope();
  // listMyShopProducts already restricts rows to the authenticated owner_id. Do not filter these rows by the currently selected publish identity: products published as a managed merchant still belong to this account.
  const mine = myProductsQuery.data ?? [];
  const demoMine = actor === 'justin-sports' ? merchantOffers.filter(o => o.kind === 'product').map(demoOfferProduct) : [];
  const sellerKeys = [...new Set([...mine, ...demoMine].map(p => p.sellerKey))];
  const productCard = (product: ShopProduct, demo = false) => <article className="program-item" key={product.id}><Link to="/store/$productId" params={{productId:product.id}}>{product.image ? <img className="program-photo" src={product.image} alt={product.title}/> : <EventAutoCover title={product.title} sport="badminton" label="Products" />}<h3>{product.title}</h3></Link><b>RM {product.price.toFixed(2)}</b><p>{product.description}</p>{!demo && <p className={product.stockQuantity !== null && product.stockQuantity <= 5 ? 'text-xs font-semibold text-amber-600' : 'text-xs text-muted-foreground'}>{product.stockQuantity === null ? '库存未跟踪' : product.stockQuantity === 0 ? '已售罄' : product.stockQuantity <= 5 ? `库存偏低：剩余 ${product.stockQuantity} 件` : `库存：${product.stockQuantity} 件`}</p>}{!demo && <ManageProduct product={product}/>}</article>;
  const createOrders = useServerFn(createStoreOrders);
  const startStripeCheckout = useServerFn(createStripeStoreCheckout);
  const [checkoutBusy,setCheckoutBusy] = useState(false);
  const loadBuyerOrders = useServerFn(listMyStoreOrders);
  const cancelBuyerOrder = useServerFn(cancelMyStoreOrder);
  const refundBuyerOrder = useServerFn(requestStoreOrderRefund);
  const [orderError,setOrderError] = useState('');
  const [cancellingOrderId,setCancellingOrderId] = useState<string|null>(null);
  const tab = initialTab;
  const catalogQuery = useQuery({ queryKey: ['shop-products'], queryFn: () => listShopProducts() });
  const [address, setAddress] = useState({ name:'', phone:'', address:'', city:'', postcode:'' });
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(focusOrderId ?? null);
  useEffect(() => {
    const catalog = products.length ? products : [
      ...(catalogQuery.data ?? []),
      ...merchantOffers.filter(offer => offer.kind === 'product' || offer.kind === 'membership').map(demoOfferProduct),
    ];
    if (!products.length && !catalogQuery.isSuccess) return;
    const available = new Set(catalog.map(p => p.id));
    setState(current => {
      const cart = current.cart.filter(line => available.has(line.productId));
      const wishlist = current.wishlist.filter(id => available.has(id));
      return cart.length === current.cart.length && wishlist.length === current.wishlist.length
        ? current : { ...current, cart, wishlist };
    });
  }, [products, catalogQuery.data, catalogQuery.isSuccess]);
  const byId = useMemo(() => new Map(products.map(p => [p.id, p])), [products]);
  const cartItems = state.cart.flatMap(line => { const p = byId.get(line.productId); return p ? [{ ...line, product: p }] : []; });
  const total = cartItems.reduce((sum, x) => sum + x.product.price * x.quantity, 0);
  const selectedAddress = state.addresses.find(a => a.id === selectedAddressId) ?? state.addresses.find(a => a.isDefault) ?? null;
  async function refreshBuyerOrders() {
    if (!user) return;
    const rows = await loadBuyerOrders();
    const remoteOrders: Order[] = (rows as any[]).map(row => ({
      id: row.order_number,
      createdAt: row.created_at,
      items: (row.items ?? []).map((item:any) => ({ productId:item.productId, quantity:item.quantity })),
      itemSnapshots: (row.items ?? []).map((item:any) => ({ productId:item.productId, title:item.title, price:Number(item.price), quantity:item.quantity, image:byId.get(item.productId)?.image ?? '' })),
      deliveryAddress: row.delivery_address,
      total: Number(row.subtotal),
      status: row.status,
      trackingNumber: row.tracking_number,
    }));
    setState(s => ({ ...s, orders: [...remoteOrders, ...s.orders.filter(local => !remoteOrders.some(remote => remote.id === local.id))] }));
  }
  async function refundOrder(order: Order) {
    setOrderError(''); setCancellingOrderId(order.id);
    try { await refundBuyerOrder({ data: { orderNumber: order.id } }); await refreshBuyerOrders(); }
    catch(e) { setOrderError(e instanceof Error ? e.message : 'Refund could not be requested.'); }
    finally { setCancellingOrderId(null); }
  }
  async function cancelOrder(order: Order) {
    setOrderError('');
    setCancellingOrderId(order.id);
    try {
      if (user) {
        await cancelBuyerOrder({ data: { orderNumber: order.id } });
        await refreshBuyerOrders();
      } else {
        setState(s => ({ ...s, orders: s.orders.map(item => item.id === order.id ? { ...item, status: 'Cancelled' } : item) }));
      }
    } catch (e) {
      setOrderError(e instanceof Error ? e.message : 'This order could not be cancelled.');
    } finally {
      setCancellingOrderId(null);
    }
  }
  useEffect(() => {
    if (tab !== 'orders' || !user) return;
    void refreshBuyerOrders().catch(() => undefined);
  }, [tab,user?.id,loadBuyerOrders,byId]);
  async function placeDemoOrder() {
    if (!cartItems.length || !selectedAddress) return;
    if (user && cartItems.every(x => !x.product.id.startsWith('demo-offer-'))) {
      setOrderError(''); setCheckoutBusy(true);
      try {
        const result = await startStripeCheckout({ data: {
          items: cartItems.map(x => ({ productId:x.productId, quantity:x.quantity })),
          address: { name:selectedAddress.name, phone:selectedAddress.phone, address:selectedAddress.address, city:selectedAddress.city, postcode:selectedAddress.postcode },
        } });
        if (!result.url) throw new Error('Stripe did not return a Checkout URL.');
        window.location.assign(result.url);
      } catch(e) { setOrderError(e instanceof Error ? e.message : 'Stripe Checkout could not be started.'); setCheckoutBusy(false); }
      return;
    }
    setOrderError('');
    const itemSnapshots = cartItems.map(x => ({ productId: x.productId, title: x.product.title, image: x.product.image, price: x.product.price, quantity: x.quantity }));
    try {
      const containsDemoProduct = cartItems.some(x => x.product.id.startsWith('demo-offer-'));
      if (user && !containsDemoProduct) {
        const result = await createOrders({ data:{ items:cartItems.map(x=>({productId:x.productId,quantity:x.quantity})), address:{name:selectedAddress.name,phone:selectedAddress.phone,address:selectedAddress.address,city:selectedAddress.city,postcode:selectedAddress.postcode} } });
        const created: Order[] = (result.orders as any[]).map(row => ({
          id:row.order_number, createdAt:row.created_at,
          items:(row.items??[]).map((item:any)=>({productId:item.productId,quantity:item.quantity})),
          itemSnapshots:(row.items??[]).map((item:any)=>({productId:item.productId,title:item.title,price:Number(item.price),quantity:item.quantity,image:byId.get(item.productId)?.image??''})),
          deliveryAddress:row.delivery_address,total:Number(row.subtotal),status:row.status,
        }));
        setState(s=>({...s,orders:[...created,...s.orders.filter(local=>!created.some(remote=>remote.id===local.id))],cart:[]}));
      } else {
        setState(s => ({ ...s, orders: [{ id: 'JI-' + Date.now().toString().slice(-8), createdAt: new Date().toISOString(), items: s.cart, itemSnapshots, deliveryAddress: selectedAddress, total, status: 'Pending payment' }, ...s.orders], cart: [] }));
      }
    } catch(e) { setOrderError(e instanceof Error ? e.message : 'Your order could not be placed.'); }
  }
  const sectionTitle = ({ cart: 'Cart', wishlist: 'Wishlist', orders: 'My Orders', vouchers: 'Voucher Wallet', addresses: 'Address Book', sellerOrders: 'Seller Orders', myProducts: 'My Products', notifications: 'Notifications' } as const)[tab];
  return <section className="site-container section">
    <p className="section-label">JUSTIN STORE</p><h1 className="section-heading">{sectionTitle}</h1>
    
    {tab==='cart' && <div className="space-y-4">{cartItems.length ? <>{cartItems.map(x=><article key={x.productId} className="flex gap-4 border rounded-xl p-3 items-center">{x.product.image ? <img src={x.product.image} alt="" className="w-20 h-20 rounded-lg object-cover"/> : <div className="w-20 h-20 shrink-0 overflow-hidden rounded-lg"><EventAutoCover title={x.product.title} sport="badminton" label="Products"/></div>}<div className="flex-1 min-w-0"><b>{x.product.title}</b><p>RM {x.product.price.toFixed(2)}</p>{x.product.stockQuantity !== null && <p className={x.product.stockQuantity < x.quantity ? 'mt-1 text-xs font-semibold text-destructive' : 'mt-1 text-xs text-muted-foreground'}>{x.product.stockQuantity < x.quantity ? `库存不足，仅剩 ${x.product.stockQuantity} 件` : `库存 ${x.product.stockQuantity} 件`}</p>}<div className="flex items-center gap-2 mt-2"><Button size="icon" variant="outline" onClick={()=>setQty(x.productId,x.quantity-1)}><Minus/></Button>{x.quantity}<Button size="icon" variant="outline" disabled={x.product.stockQuantity !== null && x.quantity >= x.product.stockQuantity} onClick={()=>setQty(x.productId,x.quantity+1)}><Plus/></Button></div></div><Button variant="ghost" size="icon" onClick={()=>setQty(x.productId,0)}><Trash2/></Button></article>)}<div className="rounded-xl border p-3 space-y-2"><div className="flex items-center justify-between gap-2"><b>Delivery address</b><span className="text-xs text-muted-foreground">{state.addresses.length} saved</span></div>{state.addresses.length ? <select aria-label="Select delivery address" className="w-full rounded-md border bg-background px-3 py-2 text-sm" value={selectedAddress?.id ?? ''} onChange={e=>setSelectedAddressId(e.target.value)}>{state.addresses.map(a=><option key={a.id} value={a.id}>{a.name} · {a.address}, {a.city}{a.isDefault?' (Default)':''}</option>)}</select> : <p className="text-sm text-muted-foreground">Add a delivery address in Addresses before placing an order.</p>}{selectedAddress&&<p className="text-sm text-muted-foreground">{selectedAddress.phone} · {selectedAddress.address}, {selectedAddress.city} {selectedAddress.postcode}</p>}</div><div className="flex justify-between font-bold text-lg"><span>Subtotal</span><span>RM {total.toFixed(2)}</span></div><Button onClick={()=>void placeDemoOrder()} disabled={!selectedAddress || checkoutBusy}>{checkoutBusy ? 'Connecting to Stripe…' : user && cartItems.every(x => !x.product.id.startsWith('demo-offer-')) ? 'Pay securely with Stripe' : 'Place demo order'}</Button>{orderError&&<p role="alert" className="text-sm text-destructive">{orderError}</p>}<p className="text-sm text-muted-foreground">{user && cartItems.every(x => !x.product.id.startsWith('demo-offer-')) ? 'Secure card payment powered by Stripe. Your order is sent to the seller only after payment is confirmed.' : 'Demo products use a local demo order and are not charged.'}</p></> : <p>Your cart is empty.</p>}</div>}
    {tab==='wishlist' && <div className="program-grid">{products.filter(p=>state.wishlist.includes(p.id)).map(p=><article className="program-item" key={p.id}><Link to="/store/$productId" params={{productId:p.id}}>{p.image ? <img className="program-photo" src={p.image} alt={p.title}/> : <div className="program-photo overflow-hidden"><EventAutoCover title={p.title} sport="badminton" label="Products"/></div>}<h3>{p.title}</h3></Link><b>RM {p.price.toFixed(2)}</b><StoreProductActions product={p} compact/></article>)}{!state.wishlist.length && <p>Your wishlist is empty.</p>}</div>}
    {tab==='orders' && <div className="space-y-3">{orderError&&<p role="alert" className="text-sm text-destructive">{orderError}</p>}{user&&<div className="flex justify-end"><Button size="sm" variant="outline" onClick={()=>void refreshBuyerOrders().catch(()=>undefined)}><RefreshCw size={15}/>Refresh orders</Button></div>}{state.orders.map(o=>{const expanded=expandedOrderId===o.id;const count=o.itemSnapshots?.reduce((n,x)=>n+x.quantity,0) ?? o.items.reduce((n,x)=>n+x.quantity,0);const stageIndex=ORDER_STAGES.indexOf(o.status as (typeof ORDER_STAGES)[number]);return <article className="border rounded-xl p-4" key={o.id}><div className="flex flex-wrap items-center justify-between gap-2"><div><b>{o.id}</b><p className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleString()}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{o.status}</span></div>{o.status==='Cancelled' ? <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">This order was cancelled.</p> : <div className="mt-4 grid grid-cols-4 gap-2" aria-label="Order progress">{ORDER_STAGES.map((stage,index)=><div key={stage} className="min-w-0"><div className={`h-1.5 rounded-full ${stageIndex>=index?'bg-primary':'bg-muted'}`} /><p className={`mt-1 text-[10px] leading-tight ${stageIndex===index?'font-semibold text-foreground':'text-muted-foreground'}`}>{stage}</p></div>)}</div>}<div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm">{count} item(s) · <b>RM {o.total.toFixed(2)}</b></p><div className="flex gap-2"><Button size="sm" variant="outline" onClick={()=>setExpandedOrderId(expanded?null:o.id)}>{expanded?'Hide details':'View details'}</Button>{o.status==='Pending payment' && <Button size="sm" variant="ghost" disabled={cancellingOrderId===o.id} onClick={()=>void cancelOrder(o)}>{cancellingOrderId===o.id?'Cancelling…':'Cancel order'}</Button>}{o.status==='Paid' && <Button size="sm" variant="outline" disabled={cancellingOrderId===o.id} onClick={()=>void refundOrder(o)}>{cancellingOrderId===o.id?'Requesting…':'Request refund'}</Button>}</div></div>{expanded && <div className="mt-4 border-t pt-4 space-y-3">{o.itemSnapshots?.length ? <div className="space-y-2">{o.itemSnapshots.map((item,i)=><div key={item.productId+'-'+i} className="flex items-center gap-3 text-sm"><img src={item.image} alt="" className="h-12 w-12 rounded-lg object-cover"/><span className="min-w-0 flex-1">{item.title} × {item.quantity}</span><b>RM {(item.price*item.quantity).toFixed(2)}</b></div>)}</div> : <p className="text-sm text-muted-foreground">Item details are unavailable for this older order.</p>}{o.deliveryAddress ? <div className="border-t pt-3 text-sm"><b>Delivery address</b><p>{o.deliveryAddress.name} · {o.deliveryAddress.phone}</p><p>{o.deliveryAddress.address}, {o.deliveryAddress.city} {o.deliveryAddress.postcode}</p></div> : <p className="text-sm text-muted-foreground">No delivery address was saved for this order.</p>}<div className="border-t pt-3 flex justify-between font-semibold"><span>Order total</span><span>RM {o.total.toFixed(2)}</span></div></div>}</article>})}{!state.orders.length && <p>No orders yet.</p>}</div>}
    {tab==='notifications' && <div className="space-y-3">
      <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">订单通知</h2><Button size="sm" variant="outline" onClick={()=>void notificationsQuery.refetch()}><RefreshCw size={14}/>刷新</Button></div>
      {!user ? <p className="rounded-xl border p-4 text-sm text-muted-foreground">登录后查看订单通知。</p> : notificationsQuery.isPending ? <p className="text-sm text-muted-foreground">正在加载通知…</p> : notificationsQuery.isError ? <p className="text-sm text-destructive">通知暂时无法加载。</p> : notificationsQuery.data?.length ? notificationsQuery.data.map((item:any)=><article key={item.id} className={item.read_at?'rounded-xl border p-4 opacity-70':'rounded-xl border border-primary/30 bg-secondary/30 p-4'}>
        <div className="flex items-start gap-3"><Bell size={17} className="mt-0.5 shrink-0 text-primary"/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">{item.title}</b><span className="text-[11px] text-muted-foreground">{new Date(item.created_at).toLocaleString()}</span></div><p className="mt-1 text-sm text-muted-foreground">{item.message}</p><p className="mt-1 text-xs text-muted-foreground">订单编号：{item.order_number}</p></div>{!item.read_at&&<Button size="sm" variant="ghost" onClick={async()=>{try{await markNotificationRead({data:{id:item.id}});await notificationsQuery.refetch();}catch{toast.error('无法更新通知状态');}}}>标为已读</Button>}</div>
      </article>) : <div className="rounded-xl border p-5 text-center"><Bell className="mx-auto text-muted-foreground"/><p className="mt-2 text-sm font-medium">暂时没有订单通知</p></div>}
    </div>}
        {tab==='sellerOrders' && <SellerOrdersPanel/>}
    {tab==='myProducts' && <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">My listed products</h2><p className="text-sm text-muted-foreground">Products published by your signed-in account, including products listed under managed merchant identities.</p></div><AddProduct/></div>{!user ? <p className="rounded-xl border p-4 text-sm text-muted-foreground">Sign in with the merchant account that owns the products.</p> : myProductsQuery.isPending ? <p className="text-sm text-muted-foreground">Loading your products…</p> : myProductsQuery.isError ? <p role="alert" className="text-sm text-destructive">Your products could not be loaded. Refresh and try again.</p> : <div className="space-y-8">{sellerKeys.map(key => <section key={key}><h3 className="font-display text-2xl mb-3">{scope.nameOf(key) || account?.profile.name || 'Personal'}</h3><div className="program-grid">{[...mine, ...demoMine].filter(p => p.sellerKey === key).map(p => productCard(p, demoMine.includes(p)))}</div></section>)}{!sellerKeys.length && <p className="text-sm text-muted-foreground">No products yet for this identity or the merchants it manages.</p>}</div>}</div>}
    {tab==='vouchers' && <div className="space-y-3"><h2 className="font-semibold">Your voucher wallet</h2>{state.vouchers.length ? state.vouchers.map(v=><article key={v.id} className="flex items-center gap-3 rounded-xl border p-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><Ticket/></div><div className="min-w-0 flex-1"><b>{v.title}</b><p className="mt-1 text-xs text-muted-foreground">Code: {v.code}</p></div><span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">{v.status}</span></article>) : <div className="rounded-xl border p-4"><Ticket/><p className="mt-2 text-sm font-semibold">还没有优惠券</p><p className="mt-1 text-sm text-muted-foreground">在商品详情页领取的优惠券会显示在这里。</p></div>}</div>}
    {tab==='addresses' && <div className="grid gap-4 md:grid-cols-2"><form className="grid gap-2" onSubmit={e=>{e.preventDefault();setState(s=>({...s,addresses:editingAddressId?s.addresses.map(a=>a.id===editingAddressId?{...a,...address}:a):[...s.addresses,{...address,id:crypto.randomUUID(),isDefault:s.addresses.length===0}]}));setAddress({name:'',phone:'',address:'',city:'',postcode:''});setEditingAddressId(null);}}><h3 className="font-semibold">{editingAddressId?'Edit delivery address':'Add delivery address'}</h3>{(['name','phone','address','city','postcode'] as const).map(k=><input key={k} required placeholder={k==='name'?'Full name':k==='phone'?'Phone number':k==='address'?'Street address':k==='city'?'City / State':'Postcode'} value={address[k]} onChange={e=>setAddress(a=>({...a,[k]:e.target.value}))} className="border rounded-md px-3 py-2 bg-background"/>)}<div className="flex gap-2"><Button type="submit">{editingAddressId?'Update address':'Save address'}</Button>{editingAddressId&&<Button type="button" variant="outline" onClick={()=>{setEditingAddressId(null);setAddress({name:'',phone:'',address:'',city:'',postcode:''});}}>Cancel</Button>}</div></form><div className="space-y-2">{state.addresses.map(a=><article key={a.id} className="border rounded-xl p-3"><b>{a.name} {a.isDefault?'· Default':''}</b><p>{a.phone}</p><p>{a.address}, {a.city} {a.postcode}</p><div className="flex flex-wrap gap-2 mt-2"><Button size="sm" variant="outline" onClick={()=>{setEditingAddressId(a.id);setAddress({name:a.name,phone:a.phone,address:a.address,city:a.city,postcode:a.postcode});}}>Edit</Button><Button size="sm" variant="outline" onClick={()=>setState(s=>({...s,addresses:s.addresses.map(x=>({...x,isDefault:x.id===a.id}))}))}>Set default</Button><Button size="sm" variant="ghost" onClick={()=>{setState(s=>({...s,addresses:s.addresses.filter(x=>x.id!==a.id)}));if(editingAddressId===a.id){setEditingAddressId(null);setAddress({name:'',phone:'',address:'',city:'',postcode:''});}}}>Delete</Button></div></article>)}{!state.addresses.length&&<p>No saved addresses yet.</p>}</div></div>}
  </section>;
}
