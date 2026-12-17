-- Store Stage 3: refunds, fulfilment history fields, and shared Stripe Checkout sessions.
-- A single Stripe Checkout Session may cover multiple seller-scoped orders.
drop index if exists public.store_orders_stripe_session_idx;
create index if not exists store_orders_stripe_session_idx
  on public.store_orders (stripe_checkout_session_id)
  where stripe_checkout_session_id is not null;

alter table public.store_orders
  add column if not exists refund_id text,
  add column if not exists refund_status text,
  add column if not exists refunded_at timestamptz,
  add column if not exists fulfilment_note text;

alter table public.store_orders drop constraint if exists store_orders_status_check;
alter table public.store_orders add constraint store_orders_status_check
  check (status in ('Pending payment','Paid','Processing','Shipped','Delivered','Cancelled','Refund pending','Refunded'));

create index if not exists store_orders_refund_id_idx
  on public.store_orders (refund_id) where refund_id is not null;

create or replace function public.guard_store_order_fulfilment()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if current_user = 'service_role' then
    return new;
  end if;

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
    or new.refund_id is distinct from old.refund_id
    or new.refund_status is distinct from old.refund_status
    or new.refunded_at is distinct from old.refunded_at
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

revoke update on public.store_orders from authenticated;
grant update (status, tracking_number, updated_at, fulfilment_note) on public.store_orders to authenticated;
