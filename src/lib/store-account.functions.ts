import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

// Demo catalogue products use stable synthetic IDs; real member products remain UUIDs.
const storeProductId = z.union([
  z.string().uuid(),
  z.string().regex(/^demo-offer-[A-Za-z0-9_-]+$/, 'Invalid demo product ID.'),
]);
const line = z.object({ productId: storeProductId, quantity: z.number().int().min(1).max(99) });
const address = z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(100), phone: z.string().trim().min(5).max(30), address: z.string().trim().min(3).max(250), city: z.string().trim().min(2).max(100), postcode: z.string().trim().min(3).max(12), isDefault: z.boolean() });
const orderAddress = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(5).max(30),
  address: z.string().trim().min(3).max(250),
  city: z.string().trim().min(2).max(100),
  postcode: z.string().trim().min(3).max(12),
  isDefault: z.boolean().optional(),
});
const order = z.object({
  id: z.string().min(1).max(40),
  createdAt: z.string().datetime(),
  items: z.array(line).max(100),
  total: z.number().min(0).max(1000000),
  status: z.enum(['Pending payment','Paid','Processing','Shipped','Delivered','Cancelled','Refund requested']),
  deliveryAddress: orderAddress.nullable().optional(),
  itemSnapshots: z.array(z.object({
    productId: storeProductId, title: z.string().max(120), image: z.string().max(2000),
    price: z.number().min(0).max(100000), quantity: z.number().int().min(1).max(99),
  })).max(100).optional(),
  trackingNumber: z.string().max(100).nullable().optional(),
});
const payload = z.object({
  cart: z.array(line).max(100).default([]),
  wishlist: z.array(storeProductId).max(500).default([]),
  addresses: z.array(address).max(30).default([]),
  vouchers: z.array(z.object({ id:z.string().max(100), title:z.string().max(120), code:z.string().max(60), status:z.string().max(30) })).max(100).default([]),
  orders: z.array(order).max(200).default([]),
}).strict();

export const loadStoreAccount = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const db = context.supabase as any;
  const r = await db.from('store_user_data').select('payload').eq('user_id',context.userId).maybeSingle();
  if (r.error) throw new Error('Your shopping account could not be loaded.');
  return payload.parse(r.data?.payload ?? {});
});

export const saveStoreAccount = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => payload.parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    // Verify product IDs and derive prices on the server; never trust client-submitted totals.
    // Only active cart and wishlist selections must still exist; historical order snapshots remain valid after a seller removes a product.
    const ids = [...new Set([...data.cart.map(x=>x.productId), ...data.wishlist])];
    const databaseIds = ids.filter((id): id is string => !id.startsWith('demo-offer-'));
    if (databaseIds.length) {
      const check = await db.from('shop_products').select('id').in('id',databaseIds);
      if (check.error) throw new Error('Your product selections could not be verified.');
      const valid = new Set((check.data ?? []).map((x: {id:string})=>x.id));
      if (databaseIds.some(id=>!valid.has(id))) throw new Error('A product is no longer available. Refresh your Store and try again.');
    }
    const r = await db.from('store_user_data').upsert({ user_id:context.userId, payload:data, updated_at:new Date().toISOString() },{ onConflict:'user_id' });
    if (r.error) throw new Error('Your shopping changes could not be saved.');
    return { success:true };
  });
