-- Separate buyer-facing and seller-facing Store notifications for the Merchant sub-tabs.
alter table public.store_order_notifications
  add column if not exists recipient_role text not null default 'buyer'
  check (recipient_role in ('buyer','seller'));

update public.store_order_notifications
set recipient_role = 'seller'
where title = '商店订单有更新';

create index if not exists store_order_notifications_user_role_idx
  on public.store_order_notifications (user_id, recipient_role, created_at desc);

create or replace function public.notify_store_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  buyer_title text;
  buyer_message text;
  seller_title text;
  seller_message text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  buyer_title := '订单状态已更新';
  buyer_message := '订单 ' || new.order_number || ' 当前状态：' || new.status || '。';
  seller_title := '商家订单有更新';
  seller_message := '订单 ' || new.order_number || ' 当前状态：' || new.status || '。';

  insert into public.store_order_notifications
    (user_id, order_id, order_number, order_status, title, message, recipient_role)
  values
    (new.buyer_id, new.id, new.order_number, new.status, buyer_title, buyer_message, 'buyer');

  if new.seller_id is distinct from new.buyer_id then
    insert into public.store_order_notifications
      (user_id, order_id, order_number, order_status, title, message, recipient_role)
    values
      (new.seller_id, new.id, new.order_number, new.status, seller_title, seller_message, 'seller');
  end if;
  return new;
end;
$$;
