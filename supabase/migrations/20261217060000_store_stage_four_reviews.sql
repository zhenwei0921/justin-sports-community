-- Store 2.0 Stage 4: verified product reviews.
create table if not exists public.shop_product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.shop_products(id) on delete cascade,
  order_id uuid not null references public.store_orders(id) on delete cascade,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  seller_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null default '' check (char_length(body) <= 1200),
  verified_purchase boolean not null default true,
  moderation_status text not null default 'approved'
    check (moderation_status in ('pending','approved','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shop_product_reviews_one_per_order unique (product_id, order_id, buyer_id)
);
create index if not exists shop_product_reviews_product_idx
  on public.shop_product_reviews (product_id, created_at desc);
create index if not exists shop_product_reviews_seller_idx
  on public.shop_product_reviews (seller_id, created_at desc);
alter table public.shop_product_reviews enable row level security;
drop policy if exists "Anyone can read approved product reviews" on public.shop_product_reviews;
create policy "Anyone can read approved product reviews"
  on public.shop_product_reviews for select
  to anon, authenticated using (moderation_status = 'approved');
drop policy if exists "Buyers can read their own product reviews" on public.shop_product_reviews;
create policy "Buyers can read their own product reviews"
  on public.shop_product_reviews for select
  to authenticated using (auth.uid() = buyer_id);
revoke insert, update, delete on public.shop_product_reviews from anon, authenticated;
grant select on public.shop_product_reviews to anon, authenticated;
