import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

function publicClient() {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Reviews are temporarily unavailable.');
  return createClient(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
}

/** Public product reviews. RLS exposes approved reviews and the current buyer's own pending review. */
export const listShopProductReviews = createServerFn({ method: 'GET' })
  .inputValidator((input: unknown) => z.object({ productId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const db = publicClient();
    const result = await db.from('shop_product_reviews')
      .select('id,rating,body,verified_purchase,moderation_status,created_at')
      .eq('product_id', data.productId)
      .eq('moderation_status', 'approved')
      .order('created_at', { ascending: false })
      .limit(100);
    if (result.error) throw new Error('Product reviews could not be loaded.');
    return result.data ?? [];
  });

/** Only a buyer with a delivered order containing this product may submit one verified review. */
export const createShopProductReview = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    productId: z.string().uuid(),
    orderNumber: z.string().trim().min(1).max(40),
    rating: z.number().int().min(1).max(5),
    body: z.string().trim().max(1200).default(''),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const order = await context.supabase.from('store_orders')
      .select('id,buyer_id,seller_id,status,items')
      .eq('order_number', data.orderNumber)
      .eq('buyer_id', context.userId)
      .maybeSingle();
    if (order.error || !order.data || order.data.status !== 'Delivered') {
      throw new Error('Only delivered orders can be reviewed.');
    }
    const items = Array.isArray(order.data.items) ? order.data.items : [];
    if (!items.some((item: any) => item?.productId === data.productId)) {
      throw new Error('This product is not part of the selected order.');
    }
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const db = supabaseAdmin as any;
    const inserted = await db.from('shop_product_reviews').insert({
      product_id: data.productId,
      order_id: order.data.id,
      buyer_id: context.userId,
      seller_id: order.data.seller_id,
      rating: data.rating,
      body: data.body,
      verified_purchase: true,
      moderation_status: 'approved',
    }).select('id,rating,body,created_at,moderation_status').single();
    if (inserted.error) {
      if (inserted.error.code === '23505') throw new Error('You have already reviewed this product for this order.');
      throw new Error('Your review could not be submitted.');
    }
    return inserted.data;
  });
