-- Coupons, order snapshots, marketing opt-ins, support inbox and status history.
-- value is whole percent for type='percent' and paise for type='flat'.

create table if not exists public.coupons (
  code text primary key check (code ~ '^[A-Z0-9_-]{3,32}$'),
  type text not null check (type in ('percent','flat')),
  value bigint not null check (value >= 0),
  min_order_paise bigint not null default 0 check (min_order_paise >= 0),
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.coupons enable row level security;
grant all on public.coupons to authenticated;
drop policy if exists "Admins manage coupons" on public.coupons;
create policy "Admins manage coupons" on public.coupons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text,
  name text not null,
  size text not null check (size in ('S','M','L','XL','XXL')),
  colour text not null default '',
  unit_price_paise bigint not null check (unit_price_paise >= 0),
  quantity integer not null check (quantity > 0),
  line_total_paise bigint not null check (line_total_paise >= 0)
);
create index if not exists order_items_order_idx on public.order_items (order_id);
alter table public.order_items enable row level security;
grant select on public.order_items to authenticated;
drop policy if exists "Customers read own order items" on public.order_items;
create policy "Customers read own order items" on public.order_items for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and o.customer_id = (select auth.uid()))
);
drop policy if exists "Admins read order items" on public.order_items;
create policy "Admins read order items" on public.order_items for select to authenticated using (public.is_admin());

create table if not exists public.newsletter_subscribers (
  email text primary key check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 320),
  created_at timestamptz not null default now(),
  last_subscribed_at timestamptz not null default now(),
  subscribe_count integer not null default 1 check (subscribe_count > 0),
  source text not null default 'storefront'
);
alter table public.newsletter_subscribers enable row level security;
-- Insert-only: nobody can read the list from a browser; admin export uses a trusted function.
grant insert on public.newsletter_subscribers to anon, authenticated;
drop policy if exists "Visitors can subscribe" on public.newsletter_subscribers;
create policy "Visitors can subscribe" on public.newsletter_subscribers for insert to anon, authenticated
  with check (source = 'storefront');

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (length(name) between 1 and 120),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 320),
  phone text not null default '' check (length(phone) <= 20),
  subject text not null default '' check (length(subject) <= 160),
  message text not null check (length(message) between 1 and 5000),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);
create index if not exists contact_messages_status_created_idx on public.contact_messages (status, created_at desc);
alter table public.contact_messages enable row level security;
grant insert on public.contact_messages to anon, authenticated;
grant select, update on public.contact_messages to authenticated;
drop policy if exists "Visitors submit contact messages" on public.contact_messages;
create policy "Visitors submit contact messages" on public.contact_messages for insert to anon, authenticated
  with check (status = 'open' and (user_id is null or user_id = (select auth.uid())));
drop policy if exists "Customers read own contact messages" on public.contact_messages;
create policy "Customers read own contact messages" on public.contact_messages for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "Admins manage contact messages" on public.contact_messages;
create policy "Admins manage contact messages" on public.contact_messages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create table if not exists public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  status text,
  payment_status text,
  note text not null default '' check (length(note) <= 1000),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);
create index if not exists order_events_order_idx on public.order_events (order_id, created_at);
alter table public.order_events enable row level security;
grant select on public.order_events to authenticated;
drop policy if exists "Customers read own order events" on public.order_events;
create policy "Customers read own order events" on public.order_events for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and o.customer_id = (select auth.uid()))
);
drop policy if exists "Admins read order events" on public.order_events;
create policy "Admins read order events" on public.order_events for select to authenticated using (public.is_admin());
