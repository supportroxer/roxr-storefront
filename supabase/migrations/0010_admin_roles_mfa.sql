-- Phase 1 admin hardening: role tiers, MFA/AAL2 + 30-minute activity gates,
-- server-side RLS, RPC authorization and an append-only audit trail.
--
-- This migration REQUIRES MFA AAL2: every privileged action checks
-- coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'. Clients must call
-- public.admin_ping() after an AAL2 sign-in and while the admin session is live;
-- admin_session_active() expires after 30 minutes of inactivity.
-- Existing admin_users rows default to 'support'; promote the first owner by SQL.
-- Live RLS tests are still UNTESTED without a Supabase project.

-- Role tiers ------------------------------------------------------------------
alter table public.admin_users
  add column if not exists role text not null default 'support',
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.admin_users'::regclass and conname = 'admin_users_role_valid'
  ) then
    alter table public.admin_users add constraint admin_users_role_valid
      check (role in ('owner', 'manager', 'support'));
  end if;
end $$;

create index if not exists admin_users_role_idx on public.admin_users (role);

-- Reuse the updated_at trigger function from 0001; define it only if missing.
do $$
begin
  if not exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'set_updated_at'
  ) then
    create function public.set_updated_at() returns trigger
    language plpgsql as $fn$
    begin
      new.updated_at = now();
      return new;
    end;
    $fn$;
  end if;
end $$;

drop trigger if exists admin_users_set_updated_at on public.admin_users;
create trigger admin_users_set_updated_at before update on public.admin_users
  for each row execute function public.set_updated_at();

-- Admin activity (30-minute sliding window) -----------------------------------
create table if not exists public.admin_activity (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_seen timestamptz not null default now()
);
alter table public.admin_activity enable row level security;
revoke all on public.admin_activity from anon, authenticated;
create index if not exists admin_activity_last_seen_idx on public.admin_activity (last_seen);

create or replace function public.admin_session_active()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select (now() - a.last_seen) <= interval '30 minutes'
      from public.admin_activity a
     where a.user_id = (select auth.uid())
  ), false);
$$;

create or replace function public.admin_has_role(p_roles text[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_users u
     where u.user_id = (select auth.uid())
       and u.role = any (p_roles)
  )
  and public.admin_session_active()
  and coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2';
$$;

create or replace function public.admin_ping()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.admin_users where user_id = (select auth.uid())) then
    return false;
  end if;
  insert into public.admin_activity (user_id, last_seen)
  values ((select auth.uid()), now())
  on conflict (user_id) do update set last_seen = excluded.last_seen;
  return true;
end;
$$;

revoke all on function public.admin_session_active() from public, anon;
revoke all on function public.admin_has_role(text[]) from public, anon;
revoke all on function public.admin_ping() from public, anon;
grant execute on function public.admin_session_active() to authenticated;
grant execute on function public.admin_has_role(text[]) to authenticated;
grant execute on function public.admin_ping() to authenticated;

-- RLS: replace every permissive is_admin()-only policy on the admin tables ----
-- Catalog and coupons: owner/manager write; public reads stay as before.
drop policy if exists "Admins manage products" on public.products;
drop policy if exists "Owners and managers manage products" on public.products;
create policy "Owners and managers manage products" on public.products for all to authenticated
  using (public.admin_has_role(array['owner', 'manager']))
  with check (public.admin_has_role(array['owner', 'manager']));
drop policy if exists "Public can read published products" on public.products;
create policy "Public can read published products" on public.products for select to anon, authenticated
  using (published);

drop policy if exists "Admins manage variants" on public.product_variants;
drop policy if exists "Owners and managers manage variants" on public.product_variants;
create policy "Owners and managers manage variants" on public.product_variants for all to authenticated
  using (public.admin_has_role(array['owner', 'manager']))
  with check (public.admin_has_role(array['owner', 'manager']));
drop policy if exists "Public read variants of published products" on public.product_variants;
create policy "Public read variants of published products" on public.product_variants
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and p.published)
  );

drop policy if exists "Admins manage store settings" on public.store_settings;
drop policy if exists "Owners and managers manage store settings" on public.store_settings;
create policy "Owners and managers manage store settings" on public.store_settings for all to authenticated
  using (public.admin_has_role(array['owner', 'manager']))
  with check (public.admin_has_role(array['owner', 'manager']));
drop policy if exists "Public read store settings" on public.store_settings;
create policy "Public read store settings" on public.store_settings for select to anon, authenticated
  using (true);

drop policy if exists "Admins manage coupons" on public.coupons;
drop policy if exists "Owners and managers manage coupons" on public.coupons;
create policy "Owners and managers manage coupons" on public.coupons for all to authenticated
  using (public.admin_has_role(array['owner', 'manager']))
  with check (public.admin_has_role(array['owner', 'manager']));

-- Orders: all admin roles read; writes only via owner/manager RPCs below.
drop policy if exists "Admins read orders" on public.orders;
drop policy if exists "Admin roles read orders" on public.orders;
create policy "Admin roles read orders" on public.orders for select to authenticated
  using (public.admin_has_role(array['owner', 'manager', 'support']));
drop policy if exists "Admins update orders" on public.orders;
drop policy if exists "Owners and managers update orders" on public.orders;
create policy "Owners and managers update orders" on public.orders for update to authenticated
  using (public.admin_has_role(array['owner', 'manager']))
  with check (public.admin_has_role(array['owner', 'manager']));

-- Inboxes: all admin roles read; status changes only via the RPCs below.
drop policy if exists "Admins manage support requests" on public.support_requests;
drop policy if exists "Admin roles read support requests" on public.support_requests;
create policy "Admin roles read support requests" on public.support_requests for select to authenticated
  using (public.admin_has_role(array['owner', 'manager', 'support']));

drop policy if exists "Admins manage contact messages" on public.contact_messages;
drop policy if exists "Admin roles read contact messages" on public.contact_messages;
create policy "Admin roles read contact messages" on public.contact_messages for select to authenticated
  using (public.admin_has_role(array['owner', 'manager', 'support']));

drop policy if exists "Admins read audit log" on public.admin_audit_log;
drop policy if exists "Admin roles read audit log" on public.admin_audit_log;
create policy "Admin roles read audit log" on public.admin_audit_log for select to authenticated
  using (public.admin_has_role(array['owner', 'manager', 'support']));

-- Membership: everyone sees their own row; owners manage the rest.
drop policy if exists "Admins can read their own membership" on public.admin_users;
drop policy if exists "Users read own admin membership" on public.admin_users;
create policy "Users read own admin membership" on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "Owners read all admin users" on public.admin_users;
create policy "Owners read all admin users" on public.admin_users for select to authenticated
  using (public.admin_has_role(array['owner']));
drop policy if exists "Owners insert admin users" on public.admin_users;
create policy "Owners insert admin users" on public.admin_users for insert to authenticated
  with check (public.admin_has_role(array['owner']));
drop policy if exists "Owners update admin users" on public.admin_users;
create policy "Owners update admin users" on public.admin_users for update to authenticated
  using (public.admin_has_role(array['owner']) and user_id <> (select auth.uid()))
  with check (public.admin_has_role(array['owner']) and user_id <> (select auth.uid()));
drop policy if exists "Owners delete admin users" on public.admin_users;
create policy "Owners delete admin users" on public.admin_users for delete to authenticated
  using (public.admin_has_role(array['owner']) and user_id <> (select auth.uid()));
grant insert, update, delete on public.admin_users to authenticated;

-- RPC authorization: SECURITY DEFINER functions bypass table RLS, so they must
-- re-check the tier themselves (replacements keep the bodies from 0009).
create or replace function public.log_admin_action(p_action text, p_target text default '', p_detail jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.admin_has_role(array['owner', 'manager', 'support']) then raise exception 'NOT_AUTHORIZED'; end if;
  insert into public.admin_audit_log (actor, action, target, detail)
  values ((select auth.uid()), left(p_action, 80), left(coalesce(p_target, ''), 160), coalesce(p_detail, '{}'::jsonb));
end;
$$;

create or replace function public.set_product_variants(p_product_id text, p_stocks jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare item record; amount integer;
begin
  if not public.admin_has_role(array['owner', 'manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if jsonb_typeof(p_stocks) <> 'object' then raise exception 'INVALID_STOCK'; end if;
  if not exists (select 1 from public.products where id = p_product_id) then raise exception 'PRODUCT_NOT_FOUND'; end if;
  for item in select key, value from jsonb_each(p_stocks) loop
    if item.key not in ('S', 'M', 'L', 'XL', 'XXL') then raise exception 'INVALID_SIZE'; end if;
    amount := (item.value #>> '{}')::integer;
    if amount is null or amount < 0 or amount > 1000000 then raise exception 'INVALID_STOCK'; end if;
    insert into public.product_variants (product_id, size, stock, reserved)
      values (p_product_id, item.key, amount, 0)
      on conflict (product_id, size) do update set stock = excluded.stock;
  end loop;
end;
$$;

create or replace function public.adjust_product_stock(p_product_id text, p_size text, p_delta integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.admin_has_role(array['owner', 'manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_size not in ('S', 'M', 'L', 'XL', 'XXL') or p_delta = 0 or abs(p_delta) > 1000 then
    raise exception 'INVALID_STOCK';
  end if;
  update public.product_variants
     set stock = greatest(reserved, least(1000000, stock + p_delta))
   where product_id = p_product_id and size = p_size;
  if not found then raise exception 'PRODUCT_NOT_FOUND'; end if;
end;
$$;

create or replace function public.set_order_status(p_order uuid, p_status text, p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare old_status text;
begin
  if not public.admin_has_role(array['owner', 'manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_status not in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled') then raise exception 'INVALID_STATUS'; end if;
  select status into old_status from public.orders where id = p_order for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if old_status = 'cancelled' and p_status <> 'cancelled' then raise exception 'CANCELLED_ORDER'; end if;
  update public.orders
     set status = p_status,
         cancelled_at = case when p_status = 'cancelled' then now() else null end
   where id = p_order;
  if p_status = 'cancelled' and old_status <> 'cancelled' then
    perform public.release_stock(
      coalesce((select jsonb_agg(jsonb_build_object('product_id', product_id, 'size', size, 'quantity', quantity))
                  from public.order_items where order_id = p_order), '[]'::jsonb));
  end if;
  insert into public.order_events (order_id, status, note, created_by)
    values (p_order, p_status, left(coalesce(p_note, ''), 1000), (select auth.uid()));
  perform public.log_admin_action('order_status', p_order::text, jsonb_build_object('from', old_status, 'to', p_status));
end;
$$;

create or replace function public.set_support_status(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.admin_has_role(array['owner', 'manager', 'support']) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_status not in ('open', 'closed') then raise exception 'INVALID_STATUS'; end if;
  update public.support_requests set status = p_status where id = p_id;
  if not found then raise exception 'REQUEST_NOT_FOUND'; end if;
  perform public.log_admin_action('support_status', p_id::text, jsonb_build_object('status', p_status));
end;
$$;

create or replace function public.set_contact_status(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.admin_has_role(array['owner', 'manager', 'support']) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_status not in ('open', 'closed') then raise exception 'INVALID_STATUS'; end if;
  update public.contact_messages set status = p_status where id = p_id;
  if not found then raise exception 'MESSAGE_NOT_FOUND'; end if;
  perform public.log_admin_action('contact_status', p_id::text, jsonb_build_object('status', p_status));
end;
$$;

-- Immutable audit trail -------------------------------------------------------
create or replace function public.audit_admin_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_row jsonb;
  v_target text;
begin
  -- Service-role writes carry no user; those callers log through their own path.
  if (select auth.uid()) is null then return null; end if;

  if tg_op = 'DELETE' then
    v_row := to_jsonb(old);
  else
    v_row := to_jsonb(new);
  end if;
  -- Never persist credentials, payment identifiers or customer contact details.
  v_row := v_row - array[
    'password', 'password_hash', 'secret', 'token', 'api_key', 'apikey',
    'authorization', 'otp', 'idempotency_key', 'razorpay_order_id',
    'razorpay_payment_id', 'email', 'phone', 'delivery_address'
  ];
  v_target := coalesce(v_row->>'id', v_row->>'user_id', v_row->>'code', v_row->>'product_id', '');

  insert into public.admin_audit_log (actor, action, target, detail)
  values ((select auth.uid()), left(tg_table_name::text || '_' || tg_op, 80), left(v_target, 160), v_row);
  return null;
end;
$$;

drop trigger if exists products_audit_write on public.products;
create trigger products_audit_write after insert or update or delete on public.products
  for each row execute function public.audit_admin_write();
drop trigger if exists product_variants_audit_write on public.product_variants;
create trigger product_variants_audit_write after insert or update or delete on public.product_variants
  for each row execute function public.audit_admin_write();
drop trigger if exists store_settings_audit_write on public.store_settings;
create trigger store_settings_audit_write after insert or update or delete on public.store_settings
  for each row execute function public.audit_admin_write();
drop trigger if exists coupons_audit_write on public.coupons;
create trigger coupons_audit_write after insert or update or delete on public.coupons
  for each row execute function public.audit_admin_write();
drop trigger if exists support_requests_audit_write on public.support_requests;
create trigger support_requests_audit_write after insert or update or delete on public.support_requests
  for each row execute function public.audit_admin_write();
drop trigger if exists contact_messages_audit_write on public.contact_messages;
create trigger contact_messages_audit_write after insert or update or delete on public.contact_messages
  for each row execute function public.audit_admin_write();
drop trigger if exists admin_users_audit_write on public.admin_users;
create trigger admin_users_audit_write after insert or update or delete on public.admin_users
  for each row execute function public.audit_admin_write();
drop trigger if exists orders_audit_write on public.orders;
create trigger orders_audit_write after insert or update or delete on public.orders
  for each row execute function public.audit_admin_write();

create or replace function public.reject_audit_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'ADMIN_AUDIT_LOG_IS_APPEND_ONLY';
end;
$$;

drop trigger if exists admin_audit_log_append_only on public.admin_audit_log;
create trigger admin_audit_log_append_only before update or delete on public.admin_audit_log
  for each row execute function public.reject_audit_mutation();

revoke insert, update, delete on public.admin_audit_log from anon, authenticated;

-- Constraints and admin indexes ----------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.coupons'::regclass and conname = 'coupons_value_nonnegative'
  ) then
    alter table public.coupons add constraint coupons_value_nonnegative check (value >= 0);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.coupons'::regclass and conname = 'coupons_percent_max_100'
  ) then
    alter table public.coupons add constraint coupons_percent_max_100
      check (type <> 'percent' or value <= 100);
  end if;
end $$;

create index if not exists coupons_active_expires_idx on public.coupons (active, expires_at);
create index if not exists support_requests_user_status_idx on public.support_requests (user_id, status);
create index if not exists contact_messages_status_created_idx on public.contact_messages (status, created_at desc);
create index if not exists orders_status_created_idx on public.orders (status, created_at desc);

-- Reminder: live RLS/MFA behaviour is UNTESTED without a Supabase project.
