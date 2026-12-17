-- Store 2.0 Stage 4: inventory tracking and atomic stock reservation.
alter table public.shop_products
  add column if not exists stock_quantity integer
  check (stock_quantity is null or stock_quantity >= 0);

comment on column public.shop_products.stock_quantity is
  'NULL means inventory is not tracked; non-negative integer means available units.';

create or replace function public.reserve_shop_product_stock(p_product_id uuid, p_quantity integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  if p_quantity is null or p_quantity < 1 then
    raise exception 'Invalid stock reservation quantity.';
  end if;
  update public.shop_products
    set stock_quantity = stock_quantity - p_quantity
    where id = p_product_id
      and (stock_quantity is null or stock_quantity >= p_quantity);
  get diagnostics affected = row_count;
  return affected = 1;
end;
$$;

create or replace function public.release_shop_product_stock(p_product_id uuid, p_quantity integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_quantity is null or p_quantity < 1 then
    raise exception 'Invalid stock release quantity.';
  end if;
  update public.shop_products
    set stock_quantity = stock_quantity + p_quantity
    where id = p_product_id and stock_quantity is not null;
end;
$$;

revoke all on function public.reserve_shop_product_stock(uuid, integer) from public, anon, authenticated;
revoke all on function public.release_shop_product_stock(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_shop_product_stock(uuid, integer) to service_role;
grant execute on function public.release_shop_product_stock(uuid, integer) to service_role;
