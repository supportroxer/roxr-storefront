-- Base schema carried over from admin_roles.sql. Run migrations in filename order.
-- The first administrator must be granted manually after creating their auth user.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;
drop policy if exists "Admins can read their own membership" on public.admin_users;
create policy "Admins can read their own membership" on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));

-- Shared helper used by every admin policy below and by later migrations.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.products (
  id text primary key,
  data jsonb not null,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.products enable row level security;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
drop policy if exists "Public can read published products" on public.products;
create policy "Public can read published products" on public.products for select to anon, authenticated using (published);
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create table if not exists public.store_settings (
  id text primary key check (id = 'storefront'),
  data jsonb not null default '{}'::jsonb
);
alter table public.store_settings enable row level security;
grant select on public.store_settings to anon, authenticated;
grant insert, update, delete on public.store_settings to authenticated;
drop policy if exists "Public read store settings" on public.store_settings;
create policy "Public read store settings" on public.store_settings for select to anon, authenticated using (true);
drop policy if exists "Admins manage store settings" on public.store_settings;
create policy "Admins manage store settings" on public.store_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id),
  order_reference text not null check (length(order_reference) between 1 and 100),
  reason text not null check (length(reason) between 1 and 100),
  notes text not null default '' check (length(notes) <= 3000),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
alter table public.support_requests enable row level security;
grant select, insert, update on public.support_requests to authenticated;
drop policy if exists "Customers submit own support requests" on public.support_requests;
create policy "Customers submit own support requests" on public.support_requests for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'open');
drop policy if exists "Customers read own support requests" on public.support_requests;
create policy "Customers read own support requests" on public.support_requests for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Admins manage support requests" on public.support_requests;
create policy "Admins manage support requests" on public.support_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Orders are created only by a trusted checkout service after validating prices,
-- inventory and payment. Browser users cannot create or change orders directly.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id),
  customer_name text not null,
  email text not null,
  phone text not null,
  delivery_address jsonb not null,
  items jsonb not null,
  total_paise bigint not null check (total_paise >= 0),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid','refunded')),
  status text not null default 'pending' check (status in ('pending','confirmed','shipped','delivered','cancelled')),
  created_at timestamptz not null default now()
);
alter table public.orders enable row level security;
grant select, update on public.orders to authenticated;
drop policy if exists "Customers read own orders" on public.orders;
create policy "Customers read own orders" on public.orders for select to authenticated using (customer_id = (select auth.uid()));
drop policy if exists "Admins read orders" on public.orders;
create policy "Admins read orders" on public.orders for select to authenticated using (public.is_admin());
drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- Limit browser updates to fulfilment status; payment status is service-controlled.
revoke update on public.orders from authenticated;
grant update (status) on public.orders to authenticated;
create index if not exists orders_customer_created_idx on public.orders (customer_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
