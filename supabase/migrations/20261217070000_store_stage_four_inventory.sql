-- Store 2.0 Stage 4: inventory tracking and idempotent stock reservations.
alter table public.shop_products
  add column if not exists stock_quantity integer
  check (stock_quantity is null or stock_quantity >= 0);

alter table public.store_orders
  add column if not exists stock_reservation_key text;

comment on column public.shop_products.stock_quantity is
  'NULL means inventory is not tracked; non-negative integer means available units.';

create table if not exists public.store_stock_reservations (
  reservation_key text not null,
  product_id uuid not null references public.shop_products(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  released_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (reservation_key, product_id)
);
alter table public.store_stock_reservations enable row level security;
revoke all on public.store_stock_reservations from anon, authenticated;
grant all on public.store_stock_reservations to service_role;

create or replace function public.reserve_shop_product_stock(p_product_id uuid, p_quantity integer, p_reservation_key text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_count integer;
  affected integer;
begin
  if p_quantity is null or p_quantity < 1 or p_reservation_key is null or length(p_reservation_key) < 8 then
    raise exception 'Invalid stock reservation.';
  end if;
  insert into public.store_stock_reservations (reservation_key, product_id, quantity)
    values (p_reservation_key, p_product_id, p_quantity)
    on conflict (reservation_key, product_id) do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count = 0 then
    return true;
  end if;
  update public.shop_products
    set stock_quantity = stock_quantity - p_quantity
    where id = p_product_id
      and (stock_quantity is null or stock_quantity >= p_quantity);
  get diagnostics affected = row_count;
  if affected <> 1 then
    delete from public.store_stock_reservations
      where reservation_key = p_reservation_key and product_id = p_product_id;
    return false;
  end if;
  return true;
end;
$$;

create or replace function public.release_shop_product_stock(p_product_id uuid, p_reservation_key text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  reserved_quantity integer;
begin
  update public.store_stock_reservations
    set released_at = now()
    where reservation_key = p_reservation_key
      and product_id = p_product_id
      and released_at is null
    returning quantity into reserved_quantity;
  if reserved_quantity is not null then
    update public.shop_products
      set stock_quantity = stock_quantity + reserved_quantity
      where id = p_product_id and stock_quantity is not null;
  end if;
end;
$$;

revoke all on function public.reserve_shop_product_stock(uuid, integer, text) from public, anon, authenticated;
revoke all on function public.release_shop_product_stock(uuid, text) from public, anon, authenticated;
grant execute on function public.reserve_shop_product_stock(uuid, integer, text) to service_role;
grant execute on function public.release_shop_product_stock(uuid, text) to service_role;
