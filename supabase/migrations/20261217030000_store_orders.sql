-- Durable Store orders: one seller-scoped order per seller in a buyer's cart.
create table if not exists public.store_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  seller_id uuid not null references auth.users(id) on delete cascade,
  items jsonb not null default '[]'::jsonb,
  delivery_address jsonb not null,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  status text not null default 'Pending payment'
    check (status in ('Pending payment','Processing','Shipped','Delivered','Cancelled')),
  tracking_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint store_orders_items_array check (jsonb_typeof(items) = 'array'),
  constraint store_orders_address_object check (jsonb_typeof(delivery_address) = 'object')
);
create index if not exists store_orders_buyer_created_idx on public.store_orders (buyer_id, created_at desc);
create index if not exists store_orders_seller_created_idx on public.store_orders (seller_id, created_at desc);
alter table public.store_orders enable row level security;
drop policy if exists "Buyers can read their own orders" on public.store_orders;
create policy "Buyers can read their own orders" on public.store_orders
  for select to authenticated using (auth.uid() = buyer_id);
drop policy if exists "Sellers can read orders for their products" on public.store_orders;
create policy "Sellers can read orders for their products" on public.store_orders
  for select to authenticated using (auth.uid() = seller_id);
drop policy if exists "Sellers can update order fulfilment" on public.store_orders;
create policy "Sellers can update order fulfilment" on public.store_orders
  for update to authenticated using (auth.uid() = seller_id) with check (auth.uid() = seller_id);
grant select, insert, update on public.store_orders to authenticated;
