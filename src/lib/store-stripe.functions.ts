import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

const inputSchema = z.object({
  items: z.array(z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(99) })).min(1).max(100),
  address: z.object({
    name: z.string().trim().min(1).max(100),
    phone: z.string().trim().min(5).max(30),
    address: z.string().trim().min(3).max(250),
    city: z.string().trim().min(2).max(100),
    postcode: z.string().trim().min(3).max(12),
  }),
  voucherCode: z.string().trim().max(60).optional(),
});

async function stripeRequest(path: string, params: URLSearchParams, idempotencyKey?: string) {
  const secret = process.env['STRIPE_SECRET_KEY'];
  if (!secret) throw new Error('Stripe is not configured. Add STRIPE_SECRET_KEY to the server environment.');
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    body: params,
  });
  const result = await response.json() as any;
  if (!response.ok) throw new Error(result?.error?.message || 'Stripe could not create the checkout session.');
  return result;
}

/** Creates seller-scoped pending orders and a server-priced Stripe Checkout Session. */
export const createStripeStoreCheckout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const db = supabaseAdmin as any;
    const ids = [...new Set(data.items.map(item => item.productId))];
    const productsResult = await db.from('shop_products')
      .select('id,owner_id,title,price,stock_quantity,photo_paths')
      .in('id', ids);
    if (productsResult.error || !productsResult.data || productsResult.data.length !== ids.length) {
      throw new Error('One or more products are no longer available.');
    }

    const products = new Map<string, any>(productsResult.data.map((p: any) => [p.id, p]));
    const groups = new Map<string, { items: any[]; subtotal: number }>();
    const stockNeeds = new Map<string, number>();
    for (const line of data.items) {
      const product = products.get(line.productId);
      if (!product?.owner_id || product.owner_id === context.userId) {
        throw new Error('A product seller could not be verified.');
      }
      const price = Number(product.price);
      stockNeeds.set(product.id, (stockNeeds.get(product.id) ?? 0) + line.quantity);
      if (!Number.isFinite(price) || price <= 0) throw new Error('A product has an invalid price.');
      const group = groups.get(product.owner_id) ?? { items: [], subtotal: 0 };
      group.items.push({
        productId: product.id, title: product.title, price, quantity: line.quantity,
        imagePath: Array.isArray(product.photo_paths) ? (product.photo_paths[0] ?? '') : '',
      });
      group.subtotal += price * line.quantity;
      groups.set(product.owner_id, group);
    }

    const subtotal = Number([...groups.values()].reduce((sum, group) => sum + group.subtotal, 0).toFixed(2));
    let couponId: string | undefined;
    if (data.voucherCode) {
      const wallet = await db.from('store_user_data').select('payload').eq('user_id', context.userId).maybeSingle();
      const voucher = (wallet.data?.payload?.vouchers ?? []).find((v: any) => v.code === data.voucherCode && v.status === 'Available');
      if (wallet.error || !voucher) throw new Error('This voucher is not available in your wallet.');
      if (data.voucherCode !== 'JUSTIN20' || subtotal < 200) {
        throw new Error('This voucher requires eligible products with a minimum subtotal of RM200.');
      }
      const coupon = await stripeRequest('coupons', new URLSearchParams({
        amount_off: '2000', currency: 'myr', duration: 'once', name: 'JustIn Store RM20 voucher',
      }));
      couponId = coupon.id;
    }

    const reservationKey = crypto.randomUUID();
    const orderRows = [...groups.entries()].map(([sellerId, group]) => ({
      order_number: 'JI-' + crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase(),
      buyer_id: context.userId, seller_id: sellerId, items: group.items,
      delivery_address: data.address, subtotal: Number(group.subtotal.toFixed(2)),
      stock_reservation_key: reservationKey,
      status: 'Pending payment',
    }));
    const inserted = await db.from('store_orders').insert(orderRows)
      .select('id,order_number,subtotal');
    if (inserted.error || !inserted.data?.length) throw new Error('Your order could not be saved. Please try again.');

    const reserved: { productId: string; quantity: number }[] = [];
    try {
      for (const [productId, quantity] of stockNeeds) {
        const reservation = await db.rpc('reserve_shop_product_stock', { p_product_id: productId, p_quantity: quantity, p_reservation_key: reservationKey });
        if (reservation.error || reservation.data !== true) {
          throw new Error('库存不足或商品已售罄，请返回购物车调整数量。');
        }
        reserved.push({ productId, quantity });
      }
    } catch (error) {
      for (const item of reserved) await db.rpc('release_shop_product_stock', { p_product_id: item.productId, p_reservation_key: reservationKey });
      await db.from('store_orders').delete().in('id', inserted.data.map((o: any) => o.id));
      throw error;
    }

    const siteUrl = (process.env['APP_URL'] || process.env['SITE_URL'] || '').replace(/\/$/, '');
    if (!siteUrl || !siteUrl.startsWith('https://')) {
      for (const item of reserved) await db.rpc('release_shop_product_stock', { p_product_id: item.productId, p_reservation_key: reservationKey });
      await db.from('store_orders').delete().in('id', inserted.data.map((o: any) => o.id));
      throw new Error('Set APP_URL to your HTTPS JustIn app URL before enabling Stripe Checkout.');
    }

    const form = new URLSearchParams({
      mode: 'payment',
      success_url: `${siteUrl}/store?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/store?payment=cancelled`,
      client_reference_id: context.userId,
      customer_creation: 'always',
      'payment_method_types[0]': 'card',
      'metadata[buyer_id]': context.userId,
      'metadata[order_ids]': inserted.data.map((o: any) => o.id).join(','),
      'payment_intent_data[metadata][buyer_id]': context.userId,
      'payment_intent_data[metadata][order_ids]': inserted.data.map((o: any) => o.id).join(','),
    });
    let index = 0;
    for (const line of data.items) {
      const product = products.get(line.productId);
      form.set(`line_items[${index}][price_data][currency]`, 'myr');
      form.set(`line_items[${index}][price_data][unit_amount]`, String(Math.round(Number(product.price) * 100)));
      form.set(`line_items[${index}][price_data][product_data][name]`, product.title);
      form.set(`line_items[${index}][quantity]`, String(line.quantity));
      index += 1;
    }
    if (couponId) form.set('discounts[0][coupon]', couponId);

    try {
      const session = await stripeRequest('checkout/sessions', form, `justin-store-${inserted.data.map((o: any) => o.id).sort().join('-')}`);
      await db.from('store_orders').update({
        stripe_checkout_session_id: session.id,
        checkout_expires_at: session.expires_at ? new Date(session.expires_at * 1000).toISOString() : null,
        discount_amount: couponId ? 20 : 0,
      }).in('id', inserted.data.map((o: any) => o.id));
      return { url: session.url as string, orderNumbers: inserted.data.map((o: any) => o.order_number) };
    } catch (error) {
      for (const item of reserved) await db.rpc('release_shop_product_stock', { p_product_id: item.productId, p_reservation_key: reservationKey });
      await db.from('store_orders').delete().in('id', inserted.data.map((o: any) => o.id)).eq('status', 'Pending payment');
      throw error;
    }
  });
