-- Store 2.0 account-scoped shopping data.
-- A single per-user JSON document keeps wishlist, cart, saved addresses and order snapshots private.
create table if not exists public.store_user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{"cart":[],"wishlist":[],"addresses":[],"vouchers":[],"orders":[]}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint store_user_data_payload_object check (jsonb_typeof(payload) = 'object')
);
alter table public.store_user_data enable row level security;
drop policy if exists "Users can read their own store data" on public.store_user_data;
create policy "Users can read their own store data" on public.store_user_data
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert their own store data" on public.store_user_data;
create policy "Users can insert their own store data" on public.store_user_data
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update their own store data" on public.store_user_data;
create policy "Users can update their own store data" on public.store_user_data
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
