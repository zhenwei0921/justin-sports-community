import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { productSchema, type ShopProduct } from '@/lib/shop-products';

function publicClient() {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Products are temporarily unavailable.');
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

/** Every listed product, newest first, with signed photo URLs (photos are readable only while listed). */
export const listShopProducts = createServerFn({ method: 'GET' }).handler(async (): Promise<ShopProduct[]> => {
  const client = publicClient();
  const r = await client.from('shop_products').select('id,seller_key,title,price,description,photo_path,created_at').order('created_at', { ascending: false }).limit(300);
  if (r.error) throw new Error('Products could not be loaded.');
  return Promise.all((r.data ?? []).map(async row => {
    let image = '';
    if (row.photo_path) { const s = await client.storage.from('member-media').createSignedUrl(row.photo_path, 3600); if (!s.error) image = s.data.signedUrl; }
    return { id: row.id, sellerKey: row.seller_key, title: row.title, price: Number(row.price), description: row.description, image, createdAt: row.created_at };
  }));
});

export const createShopProduct = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ identity: z.string().trim().min(1).max(100), product: productSchema }).parse(i))
  .handler(async ({ data, context }) => {
    const p = data.product;
    const r = await context.supabase.from('shop_products').insert({ owner_id: context.userId, seller_key: data.identity, title: p.title, price: p.price, description: p.description, photo_path: p.photoPath }).select('id').single();
    if (r.error) throw new Error('Your product could not be listed. Please try again.');
    return { id: r.data.id };
  });

const editSchema = z.object({ id: z.string().uuid(), product: productSchema.omit({ photoPath: true }) });
export const updateShopProduct = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => editSchema.parse(i))
  .handler(async ({ data, context }) => {
    const p = data.product;
    const r = await context.supabase.from('shop_products').update({ title: p.title, price: p.price, description: p.description }).eq('id', data.id).eq('owner_id', context.userId).select('id');
    if (r.error || !r.data?.length) throw new Error('This product could not be updated.');
    return { ok: true };
  });

export const deleteShopProduct = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.from('shop_products').delete().eq('id', data.id).eq('owner_id', context.userId).select('photo_path');
    if (r.error || !r.data?.length) throw new Error('This product could not be removed.');
    const path = r.data[0]?.photo_path;
    if (path) await context.supabase.storage.from('member-media').remove([path]);
    return { ok: true };
  });
