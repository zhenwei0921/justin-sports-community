-- Store 2.0 Stage 4: buyer and seller in-app order notifications.
create table if not exists public.store_order_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid not null references public.store_orders(id) on delete cascade,
  order_number text not null,
  order_status text not null,
  title text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists store_order_notifications_user_idx
  on public.store_order_notifications (user_id, created_at desc);
alter table public.store_order_notifications enable row level security;
drop policy if exists "Users can read own store notifications" on public.store_order_notifications;
create policy "Users can read own store notifications"
  on public.store_order_notifications for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists "Users can mark own store notifications read" on public.store_order_notifications;
create policy "Users can mark own store notifications read"
  on public.store_order_notifications for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
revoke insert, delete on public.store_order_notifications from anon, authenticated;
revoke update on public.store_order_notifications from anon, authenticated;
grant select on public.store_order_notifications to authenticated;
grant update (read_at) on public.store_order_notifications to authenticated;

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
  seller_title := '商店订单有更新';
  seller_message := '订单 ' || new.order_number || ' 当前状态：' || new.status || '。';
  insert into public.store_order_notifications (user_id, order_id, order_number, order_status, title, message)
    values (new.buyer_id, new.id, new.order_number, new.status, buyer_title, buyer_message);
  if new.seller_id is distinct from new.buyer_id then
    insert into public.store_order_notifications (user_id, order_id, order_number, order_status, title, message)
      values (new.seller_id, new.id, new.order_number, new.status, seller_title, seller_message);
  end if;
  return new;
end;
$$;

drop trigger if exists store_order_status_notification on public.store_orders;
create trigger store_order_status_notification
  after update of status on public.store_orders
  for each row execute function public.notify_store_order_status_change();
