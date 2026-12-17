-- Stripe Checkout linkage and verified payment lifecycle for Store orders.
alter table public.store_orders
  add column if not exists stripe_checkout_session_id text,
  add column if not exists stripe_payment_intent_id text,
  add column if not exists checkout_expires_at timestamptz,
  add column if not exists paid_at timestamptz,
  add column if not exists discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0);

create unique index if not exists store_orders_stripe_session_idx
  on public.store_orders (stripe_checkout_session_id)
  where stripe_checkout_session_id is not null;
create index if not exists store_orders_payment_intent_idx
  on public.store_orders (stripe_payment_intent_id)
  where stripe_payment_intent_id is not null;

alter table public.store_orders drop constraint if exists store_orders_status_check;
alter table public.store_orders add constraint store_orders_status_check
  check (status in ('Pending payment','Paid','Processing','Shipped','Delivered','Cancelled'));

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
    or new.stripe_checkout_session_id is distinct from old.stripe_checkout_session_id
    or new.stripe_payment_intent_id is distinct from old.stripe_payment_intent_id
    or new.paid_at is distinct from old.paid_at
    or new.created_at is distinct from old.created_at then
    raise exception 'Order details are immutable.';
  end if;

  if current_user = 'service_role' then
    return new;
  elsif auth.uid() = old.buyer_id then
    if old.status <> 'Pending payment'
      or new.status <> 'Cancelled'
      or new.tracking_number is distinct from old.tracking_number then
      raise exception 'Buyers may only cancel pending orders.';
    end if;
  elsif auth.uid() = old.seller_id then
    if not (
      (old.status = 'Paid' and new.status in ('Processing','Cancelled'))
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

-- The authenticated seller can only change fulfilment fields; payment fields stay server-only.
revoke update on public.store_orders from authenticated;
grant update (status, tracking_number, updated_at) on public.store_orders to authenticated;
