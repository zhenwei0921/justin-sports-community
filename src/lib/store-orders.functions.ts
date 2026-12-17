import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

const orderAddress = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(5).max(30),
  address: z.string().trim().min(3).max(250),
  city: z.string().trim().min(2).max(100),
  postcode: z.string().trim().min(3).max(12),
});
const orderLine = z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(99) });
const sellerOrderStatus = z.enum(['Processing', 'Shipped', 'Delivered', 'Cancelled']);

/** Creates separate durable orders for each seller represented in the buyer's cart. Prices and ownership are always read from the database. */
export const createStoreOrders = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ items: z.array(orderLine).min(1).max(100), address: orderAddress }).parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    const ids = [...new Set(data.items.map(item => item.productId))];
    const products = await db.from('shop_products')
      .select('id,owner_id,title,price,photo_paths')
      .in('id', ids);
    if (products.error || !products.data || products.data.length !== ids.length) {
      throw new Error('One or more products are no longer available.');
    }
    const byId = new Map<string, any>(products.data.map((p: any) => [p.id, p]));
    const grouped = new Map<string, { items: any[]; subtotal: number }>();
    for (const line of data.items) {
      const product = byId.get(line.productId);
      if (!product || !product.owner_id) throw new Error('A product seller could not be verified.');
      if (product.owner_id === context.userId) throw new Error('You cannot place an order for your own product.');
      const price = Number(product.price);
      if (!Number.isFinite(price) || price < 0) throw new Error('A product has an invalid price.');
      const group = grouped.get(product.owner_id) ?? { items: [], subtotal: 0 };
      group.items.push({
        productId: product.id,
        title: product.title,
        price,
        quantity: line.quantity,
        imagePath: Array.isArray(product.photo_paths) ? (product.photo_paths[0] ?? '') : '',
      });
      group.subtotal += price * line.quantity;
      grouped.set(product.owner_id, group);
    }
    const rows = [...grouped.entries()].map(([sellerId, group]) => ({
      order_number: 'JI-' + crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase(),
      buyer_id: context.userId,
      seller_id: sellerId,
      items: group.items,
      delivery_address: data.address,
      subtotal: Number(group.subtotal.toFixed(2)),
      status: 'Pending payment',
    }));
    // Insert with the server-only service client after the authenticated buyer and every product owner/price were verified above.
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const inserted = await (supabaseAdmin as any).from('store_orders').insert(rows)
      .select('id,order_number,seller_id,items,delivery_address,subtotal,status,created_at');
    if (inserted.error) throw new Error('Your order could not be saved. Please try again.');
    return { orders: inserted.data ?? [] };
  });

/** Buyers may cancel only their own pending checkout. A Stripe checkout is expired as a whole because one session may contain multiple seller orders. */
export const cancelMyStoreOrder = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderNumber: z.string().trim().min(1).max(40) }).parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    const current = await db.from('store_orders')
      .select('id,stripe_checkout_session_id,stock_reservation_key,items')
      .eq('order_number', data.orderNumber)
      .eq('buyer_id', context.userId)
      .eq('status', 'Pending payment')
      .maybeSingle();
    if (current.error || !current.data) throw new Error('This order can no longer be cancelled.');

    if (current.data.stripe_checkout_session_id) {
      const secret = process.env['STRIPE_SECRET_KEY'];
      if (!secret) throw new Error('Stripe is not configured; this checkout cannot be safely cancelled.');
      const expired = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(current.data.stripe_checkout_session_id)}/expire`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      if (!expired.ok) throw new Error('Payment may already be processing. Refresh your orders before trying again.');

      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const admin = supabaseAdmin as any;
      const group = await admin.from('store_orders')
        .select('id,items,stock_reservation_key')
        .eq('buyer_id', context.userId)
        .eq('stripe_checkout_session_id', current.data.stripe_checkout_session_id)
        .eq('status', 'Pending payment');
      if (group.error) throw new Error('The checkout was expired, but its orders could not be refreshed.');
      for (const order of group.data ?? []) {
        if (!order.stock_reservation_key) continue;
        const productIds = [...new Set((Array.isArray(order.items) ? order.items : []).map((item: any) => item?.productId).filter((id: any): id is string => typeof id === 'string'))];
        for (const productId of productIds) {
          const released = await admin.rpc('release_shop_product_stock', { p_product_id: productId, p_reservation_key: order.stock_reservation_key });
          if (released.error) throw new Error('The checkout was expired, but reserved inventory could not be released.');
        }
      }
      const cancelled = await admin.from('store_orders').update({ status: 'Cancelled', updated_at: new Date().toISOString() })
        .eq('buyer_id', context.userId)
        .eq('stripe_checkout_session_id', current.data.stripe_checkout_session_id)
        .eq('status', 'Pending payment')
        .select('id');
      if (cancelled.error) throw new Error('The checkout was expired, but its orders could not be cancelled.');
      return { id: current.data.id, status: 'Cancelled' };
    }

    const result = await db.from('store_orders')
      .update({ status: 'Cancelled', updated_at: new Date().toISOString() })
      .eq('id', current.data.id)
      .eq('buyer_id', context.userId)
      .eq('status', 'Pending payment')
      .select('id,status,updated_at')
      .maybeSingle();
    if (result.error || !result.data) throw new Error('This order can no longer be cancelled.');
    return result.data;
  });

/** Buyer view: RLS limits this result to the signed-in buyer. */
export const listMyStoreOrders = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase as any;
    const result = await db.from('store_orders')
      .select('id,order_number,items,delivery_address,subtotal,status,tracking_number,created_at,updated_at')
      .eq('buyer_id', context.userId).order('created_at', { ascending: false }).limit(200);
    if (result.error) throw new Error('Your orders could not be loaded.');
    return result.data ?? [];
  });

/** Seller view: RLS and explicit owner filter prevent access to another seller's orders. */
export const listMySellerOrders = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase as any;
    const result = await db.from('store_orders')
      .select('id,order_number,buyer_id,items,delivery_address,subtotal,status,tracking_number,created_at,updated_at')
      .eq('seller_id', context.userId).order('created_at', { ascending: false }).limit(200);
    if (result.error) throw new Error('Seller orders could not be loaded.');
    return result.data ?? [];
  });

/** Only the seller attached to an order may advance its fulfilment state. */
export const updateSellerStoreOrder = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    orderId: z.string().uuid(),
    status: sellerOrderStatus,
    trackingNumber: z.string().trim().max(100).optional(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    const current = await db.from('store_orders')
      .select('status').eq('id', data.orderId).eq('seller_id', context.userId).maybeSingle();
    if (current.error || !current.data) throw new Error('This order is not available to your seller account.');
    const allowed: Record<string, string[]> = {
      'Paid': ['Processing', 'Cancelled'],
      'Processing': ['Shipped', 'Cancelled'],
      'Shipped': ['Delivered'],
      'Delivered': [],
      'Cancelled': [],
    };
    if (!(allowed[current.data.status] ?? []).includes(data.status)) {
      throw new Error('This order cannot move to the selected status.');
    }
    const update: Record<string, unknown> = { status: data.status, updated_at: new Date().toISOString() };
    if (data.trackingNumber !== undefined) update['tracking_number'] = data.trackingNumber || null;
    const result = await db.from('store_orders').update(update)
      .eq('id', data.orderId).eq('seller_id', context.userId).select('id,status,tracking_number,updated_at').single();
    if (result.error) throw new Error('The order status could not be updated.');
    return result.data;
  });
