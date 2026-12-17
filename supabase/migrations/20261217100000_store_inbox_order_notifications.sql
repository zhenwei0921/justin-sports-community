-- Buyer order updates belong in the platform Inbox. Merchant order alerts remain in Store > Merchant > Notifications.
alter table public.member_notifications drop constraint if exists member_notifications_kind_check;
alter table public.member_notifications
  add constraint member_notifications_kind_check
  check (kind = any (array[
    'message','like','comment','follow','post','forum','join','join_request',
    'forum_like','forum_reply','announcement','join_approved','join_declined',
    'enquiry','event_ticket','event_signup','event_promoted','store_order'
  ]));

create or replace function public.notify_store_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  -- Buyer-facing notification appears in the existing global Inbox > Notifications feed.
  insert into public.member_notifications
    (recipient_user, recipient_key, actor_key, kind, target_id)
  values
    (new.buyer_id, new.buyer_id::text, 'justin-sports', 'store_order', new.id::text);

  -- Seller-facing notification stays in the Store merchant notification tab only.
  if new.seller_id is distinct from new.buyer_id then
    insert into public.store_order_notifications
      (user_id, order_id, order_number, order_status, title, message, recipient_role)
    values
      (new.seller_id, new.id, new.order_number, new.status,
       '商家订单有更新', '订单 ' || new.order_number || ' 当前状态：' || new.status || '。', 'seller');
  end if;

  return new;
end;
$$;

drop trigger if exists store_order_status_notification on public.store_orders;
create trigger store_order_status_notification
  after update of status on public.store_orders
  for each row execute function public.notify_store_order_status_change();
