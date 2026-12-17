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

async function toShopProducts(rows: any[]): Promise<ShopProduct[]> {
  const listed = rows.flatMap(row => ((row.photo_paths ?? []) as string[]).filter(path => path.startsWith(`${row.owner_id}/products/`) && !path.includes('..')));
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const signed = listed.length ? await supabaseAdmin.storage.from('member-media').createSignedUrls([...new Set(listed)], 3600) : { data: [] };
  const urls = new Map((signed.data ?? []).filter(s => s.signedUrl && s.path).map(s => [s.path as string, s.signedUrl]));
  return rows.map(row => {
    const photos = ((row.photo_paths ?? []) as string[]).flatMap(path => urls.has(path) ? [{ path, url: urls.get(path) as string }] : []);
    return { id: row.id, sellerKey: row.seller_key, title: row.title, price: Number(row.price), stockQuantity: row.stock_quantity == null ? null : Number(row.stock_quantity), description: row.description, image: photos[0]?.url ?? '', photos, createdAt: row.created_at };
  });
}

/** Every listed product, newest first, with signed photo URLs. */
export const listShopProducts = createServerFn({ method: 'GET' }).handler(async (): Promise<ShopProduct[]> => {
  const client = publicClient();
  const r = await client.from('shop_products').select('id,owner_id,seller_key,title,price,stock_quantity,description,photo_paths,created_at').order('created_at', { ascending: false }).limit(300);
  if (r.error) throw new Error('Products could not be loaded.');
  return toShopProducts(r.data ?? []);
});

/** Authenticated seller inventory: only products owned by the signed-in merchant account. */
export const listMyShopProducts = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ShopProduct[]> => {
    const r = await context.supabase.from('shop_products')
      .select('id,owner_id,seller_key,title,price,stock_quantity,description,photo_paths,created_at')
      .eq('owner_id', context.userId).order('created_at', { ascending: false }).limit(300);
    if (r.error) throw new Error('Your products could not be loaded.');
    return toShopProducts(r.data ?? []);
  });

export const createShopProduct = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ identity: z.string().trim().min(1).max(100), product: productSchema }).parse(i))
  .handler(async ({ data, context }) => {
    const p = data.product;
    const db = context.supabase as any;
    const r = await db.from('shop_products').insert({ owner_id: context.userId, seller_key: data.identity, title: p.title, price: p.price, stock_quantity: p.stockQuantity, description: p.description, photo_paths: p.photoPaths, photo_path: p.photoPaths[0] ?? '' }).select('id').single();
    if (r.error) throw new Error('Your product could not be listed. Please try again.');
    return { id: r.data.id };
  });

/** Owner edit: text, price and the full ordered photo list; photos dropped from the list are deleted. */
export const updateShopProduct = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid(), product: productSchema }).parse(i))
  .handler(async ({ data, context }) => {
    const p = data.product;
    const db = context.supabase as any;
    const before = await db.from('shop_products').select('photo_paths').eq('id', data.id).eq('owner_id', context.userId).maybeSingle();
    if (before.error || !before.data) throw new Error('This product could not be updated.');
    const r = await db.from('shop_products').update({ title: p.title, price: p.price, stock_quantity: p.stockQuantity, description: p.description, photo_paths: p.photoPaths, photo_path: p.photoPaths[0] ?? '' }).eq('id', data.id).eq('owner_id', context.userId).select('id');
    if (r.error || !r.data?.length) throw new Error('This product could not be updated.');
    const dropped = (before.data.photo_paths ?? []).filter((path: string) => !p.photoPaths.includes(path));
    if (dropped.length) await context.supabase.storage.from('member-media').remove(dropped);
    return { ok: true };
  });

export const deleteShopProduct = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.from('shop_products').delete().eq('id', data.id).eq('owner_id', context.userId).select('photo_paths');
    if (r.error || !r.data?.length) throw new Error('This product could not be removed.');
    const paths = r.data[0]?.photo_paths ?? [];
    if (paths.length) await context.supabase.storage.from('member-media').remove(paths);
    return { ok: true };
  });
