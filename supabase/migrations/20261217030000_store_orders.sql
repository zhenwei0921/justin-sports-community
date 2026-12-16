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
drop policy if exists "Buyers can cancel pending orders" on public.store_orders;
create policy "Buyers can cancel pending orders" on public.store_orders
  for update to authenticated using (auth.uid() = buyer_id) with check (auth.uid() = buyer_id);
revoke insert, update on public.store_orders from authenticated;
grant select on public.store_orders to authenticated;
grant update (status, tracking_number, updated_at) on public.store_orders to authenticated;

create or replace function public.guard_store_order_fulfilment()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.id is distinct from old.id
    or new.order_number is distinct from old.order_number
    or new.buyer_id is distinct from old.buyer_id
    or new.seller_id is distinct from old.seller_id
    or new.items is distinct from old.items
    or new.delivery_address is distinct from old.delivery_address
    or new.subtotal is distinct from old.subtotal
    or new.created_at is distinct from old.created_at then
    raise exception 'Order details are immutable.';
  end if;

  if auth.uid() = old.buyer_id then
    if old.status <> 'Pending payment'
      or new.status <> 'Cancelled'
      or new.tracking_number is distinct from old.tracking_number then
      raise exception 'Buyers may only cancel pending orders.';
    end if;
  elsif auth.uid() = old.seller_id then
    if not (
      (old.status = 'Pending payment' and new.status in ('Processing','Cancelled'))
      or (old.status = 'Processing' and new.status in ('Shipped','Cancelled'))
      or (old.status = 'Shipped' and new.status = 'Delivered')
    ) then
      raise exception 'Invalid seller order status transition.';
    end if;
  else
    raise exception 'Not authorized to update this order.';
  end if;
  return new;
end;
$$;

drop trigger if exists store_orders_guard_fulfilment on public.store_orders;
create trigger store_orders_guard_fulfilment
before update on public.store_orders
for each row execute function public.guard_store_order_fulfilment();
