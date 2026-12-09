-- Phase 2 core admin operations. All privileged RPCs re-check MFA/AAL2,
-- the 30-minute activity gate and the role tier through admin_has_role().
-- Live database behaviour is UNTESTED without a Supabase project.

-- Product fields required by the catalog editor --------------------------------
alter table public.products
  add column if not exists compare_at_paise bigint not null default 0,
  add column if not exists seo_title text not null default '',
  add column if not exists seo_description text not null default '',
  add column if not exists archived boolean not null default false,
  add column if not exists sku text not null default '';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_compare_at_nonnegative') then
    alter table public.products add constraint products_compare_at_nonnegative check (compare_at_paise >= 0);
  end if;
end $$;
create index if not exists products_archived_published_idx on public.products (archived, published, updated_at desc);
create index if not exists products_category_gender_idx on public.products (tag, gender);

-- Orders: full fulfilment flow, tracking and safe restocking -------------------
alter table public.orders
  add column if not exists courier text not null default '',
  add column if not exists restocked boolean not null default false;

do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'public.orders'::regclass and contype = 'c'
       and pg_get_constraintdef(oid) like '%shipped%'
  loop
    execute format('alter table public.orders drop constraint %I', c.conname);
  end loop;
  if not exists (select 1 from pg_constraint where conname = 'orders_status_valid') then
    alter table public.orders add constraint orders_status_valid
      check (status in ('pending','confirmed','packed','shipped','delivered','cancelled','returned','refunded'));
  end if;
end $$;

-- Inbox: requested statuses, internal note and assignee -----------------------
alter table public.support_requests
  add column if not exists phone text not null default '',
  add column if not exists internal_note text not null default '',
  add column if not exists assignee uuid references auth.users(id) on delete set null;
alter table public.contact_messages
  add column if not exists internal_note text not null default '',
  add column if not exists assignee uuid references auth.users(id) on delete set null;

do $$
declare c record;
begin
  for c in
    select conrelid, conname from pg_constraint
     where conrelid in ('public.support_requests'::regclass, 'public.contact_messages'::regclass)
       and contype = 'c' and pg_get_constraintdef(oid) like '%closed%'
  loop
    execute format('alter table %s drop constraint %I',
      case c.conrelid when 'public.support_requests'::regclass then 'public.support_requests' else 'public.contact_messages' end, c.conname);
  end loop;
end $$;
alter table public.support_requests add constraint support_requests_status_valid
  check (status in ('open','new','in_progress','resolved','closed'));
alter table public.contact_messages add constraint contact_messages_status_valid
  check (status in ('open','new','in_progress','resolved','closed'));

-- Read policies for order snapshots must use the same gate as orders -----------
drop policy if exists "Admins read order items" on public.order_items;
create policy "Admin roles read order items" on public.order_items for select to authenticated
  using (public.admin_has_role(array['owner','manager','support']));
drop policy if exists "Admins read order events" on public.order_events;
create policy "Admin roles read order events" on public.order_events for select to authenticated
  using (public.admin_has_role(array['owner','manager','support']));

-- Storage writes: owner/manager only, AAL2 + activity enforced ------------------
drop policy if exists "ROXR admins upload product images" on storage.objects;
create policy "ROXR managers upload product images" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'product-images' and public.admin_has_role(array['owner','manager'])
  );
drop policy if exists "ROXR admins edit product images" on storage.objects;
create policy "ROXR managers edit product images" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.admin_has_role(array['owner','manager']))
  with check (bucket_id = 'product-images' and public.admin_has_role(array['owner','manager']));
drop policy if exists "ROXR admins delete product images" on storage.objects;
create policy "ROXR managers delete product images" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.admin_has_role(array['owner','manager']));

-- Dashboard: aggregate in SQL, never download every row ------------------------
create or replace function public.admin_dashboard(p_range text default 'today', p_threshold integer default 5)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_from timestamptz;
  v_days integer;
  v_orders bigint;
  v_revenue bigint;
  v_pending bigint;
  v_top jsonb;
  v_chart jsonb;
  v_low bigint;
  v_open bigint;
begin
  if not public.admin_has_role(array['owner','manager','support']) then raise exception 'NOT_AUTHORIZED'; end if;
  p_range := coalesce(p_range, 'today');
  p_threshold := greatest(0, least(1000000, coalesce(p_threshold, 5)));
  if p_range = 'today' then
    v_from := date_trunc('day', now()); v_days := 1;
  elsif p_range = '7days' then
    v_from := date_trunc('day', now()) - interval '6 days'; v_days := 7;
  elsif p_range = '30days' then
    v_from := date_trunc('day', now()) - interval '29 days'; v_days := 30;
  else
    raise exception 'INVALID_RANGE';
  end if;

  select count(*), coalesce(sum(total_paise), 0), count(*) filter (where status = 'pending')
    into v_orders, v_revenue, v_pending
    from public.orders where created_at >= v_from;

  select coalesce(jsonb_agg(jsonb_build_object('name', name, 'orders', orders, 'revenue', revenue) order by revenue desc), '[]'::jsonb)
    into v_top
    from (
      select coalesce(oi.name, p.name, 'Unknown item') as name,
             count(*) as orders,
             coalesce(sum(oi.line_total_paise), 0) as revenue
        from public.order_items oi
        join public.orders o on o.id = oi.order_id
        left join public.products p on p.id = oi.product_id
       where o.created_at >= v_from
       group by 1
       order by revenue desc
       limit 5
    ) ranked;

  select coalesce(jsonb_agg(jsonb_build_object('date', to_char(day, 'YYYY-MM-DD'), 'orders', total) order by day), '[]'::jsonb)
    into v_chart
    from (
      select gs::date as day, count(o.id) as total
        from generate_series(v_from::timestamp, now()::timestamp, interval '1 day') gs
        left join public.orders o on o.created_at >= gs and o.created_at < gs + interval '1 day'
       group by gs
    ) series;

  select count(*) into v_low from public.products
   where archived = false and published and stock <= p_threshold;
  select
    (select count(*) from public.support_requests where status in ('open','new','in_progress'))
    + (select count(*) from public.contact_messages where status in ('open','new','in_progress'))
    into v_open;

  return jsonb_build_object(
    'days', v_days,
    'orders', v_orders,
    'revenue', v_revenue,
    'aov', case when v_orders = 0 then 0 else round(v_revenue::numeric / v_orders) end,
    'pending', v_pending,
    'low_stock', v_low,
    'open_support', v_open,
    'top_products', v_top,
    'chart', v_chart
  );
end;
$$;
revoke all on function public.admin_dashboard(text, integer) from public, anon;
grant execute on function public.admin_dashboard(text, integer) to authenticated;

-- Keep editor stock changes above reserved units so the variant check holds.
create or replace function public.set_product_variants(p_product_id text, p_stocks jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare item record; amount integer;
begin
  if not public.admin_has_role(array['owner','manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if jsonb_typeof(p_stocks) <> 'object' then raise exception 'INVALID_STOCK'; end if;
  if not exists (select 1 from public.products where id = p_product_id) then raise exception 'PRODUCT_NOT_FOUND'; end if;
  for item in select key, value from jsonb_each(p_stocks) loop
    if item.key not in ('S','M','L','XL','XXL') then raise exception 'INVALID_SIZE'; end if;
    amount := (item.value #>> '{}')::integer;
    if amount is null or amount < 0 or amount > 1000000 then raise exception 'INVALID_STOCK'; end if;
    insert into public.product_variants (product_id, size, stock, reserved)
      values (p_product_id, item.key, amount, 0)
      on conflict (product_id, size) do update set stock = greatest(product_variants.reserved, excluded.stock);
  end loop;
end;
$$;

-- One-field inventory update: no full-record rewrite ---------------------------
create or replace function public.admin_set_variant_stock(p_product_id text, p_size text, p_stock integer)
returns integer language plpgsql security definer set search_path = public as $$
declare v_stock integer;
begin
  if not public.admin_has_role(array['owner','manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_size not in ('S','M','L','XL','XXL') or p_stock is null or p_stock < 0 or p_stock > 1000000 then
    raise exception 'INVALID_STOCK';
  end if;
  update public.product_variants
     set stock = p_stock
   where product_id = p_product_id and size = p_size and p_stock >= reserved
   returning stock into v_stock;
  if not found then raise exception 'INVALID_STOCK_OR_SIZE'; end if;
  return v_stock;
end;
$$;
revoke all on function public.admin_set_variant_stock(text, text, integer) from public, anon;
grant execute on function public.admin_set_variant_stock(text, text, integer) to authenticated;

-- Catalog bulk actions and duplication ----------------------------------------
create or replace function public.admin_bulk_products(p_ids text[], p_action text, p_percent numeric default 0)
returns integer language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  if not public.admin_has_role(array['owner','manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if coalesce(array_length(p_ids, 1), 0) = 0 then return 0; end if;
  if p_action in ('publish','unpublish','archive','delete') then
    update public.products
       set published = case when p_action = 'publish' then true when p_action = 'unpublish' then false else published end,
           archived = case when p_action in ('archive','delete') then true else archived end
     where id = any(p_ids);
    get diagnostics v_count = row_count;
  elsif p_action = 'price' then
    if p_percent is null or p_percent <= -100 or p_percent > 10000 then raise exception 'INVALID_PERCENT'; end if;
    update public.products
       set price_paise = greatest(0, round(price_paise * (1 + p_percent / 100.0)))
     where id = any(p_ids);
    get diagnostics v_count = row_count;
  else
    raise exception 'INVALID_ACTION';
  end if;
  return v_count;
end;
$$;
revoke all on function public.admin_bulk_products(text[], text, numeric) from public, anon;
grant execute on function public.admin_bulk_products(text[], text, numeric) to authenticated;

create or replace function public.admin_duplicate_product(p_id text, p_new_id text, p_slug text)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not public.admin_has_role(array['owner','manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if not exists (select 1 from public.products where id = p_id) then raise exception 'PRODUCT_NOT_FOUND'; end if;
  if exists (select 1 from public.products where id = p_new_id or slug = p_slug) then raise exception 'DUPLICATE_SLUG'; end if;
  insert into public.products (id, name, price_paise, compare_at_paise, stock, gender, tag, fit, colors, images,
                               badge, slug, description, seo_title, seo_description, published, archived, sku)
  select p_new_id, p.name || ' (copy)', p.price_paise, p.compare_at_paise, p.stock, p.gender, p.tag, p.fit,
         p.colors, p.images, p.badge, p_slug, p.description, p.seo_title, p.seo_description, false, false, p.sku
    from public.products p where p.id = p_id;
  insert into public.product_variants (product_id, size, stock, reserved)
  select p_new_id, size, stock, 0 from public.product_variants where product_id = p_id
  on conflict (product_id, size) do update set stock = excluded.stock, reserved = 0;
  return p_new_id;
end;
$$;
revoke all on function public.admin_duplicate_product(text, text, text) from public, anon;
grant execute on function public.admin_duplicate_product(text, text, text) to authenticated;

-- Order fulfilment: validated transitions, events and tracking -----------------
create or replace function public.set_order_status(p_order uuid, p_status text, p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare
  v_old text;
  v_payment text;
  v_ok boolean;
begin
  if not public.admin_has_role(array['owner','manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_status not in ('pending','confirmed','packed','shipped','delivered','cancelled','returned','refunded') then
    raise exception 'INVALID_STATUS';
  end if;
  select status, payment_status into v_old, v_payment from public.orders where id = p_order for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v_old = p_status then return; end if;
  v_ok := case
    when v_old = 'pending' then p_status in ('confirmed','cancelled')
    when v_old = 'confirmed' then p_status in ('packed','cancelled')
    when v_old = 'packed' then p_status in ('shipped','cancelled')
    when v_old = 'shipped' then p_status in ('delivered','returned')
    when v_old = 'delivered' then p_status = 'returned'
    when v_old = 'returned' then p_status = 'refunded'
    else false
  end;
  if not v_ok then raise exception 'INVALID_TRANSITION'; end if;
  if p_status = 'refunded' and v_payment <> 'refunded' then raise exception 'PAYMENT_NOT_REFUNDED'; end if;

  update public.orders
     set status = p_status,
         cancelled_at = case when p_status = 'cancelled' then now() else null end
   where id = p_order;
  if p_status = 'cancelled' then
    if v_payment = 'unpaid' then
      perform public.release_stock(coalesce((
        select jsonb_agg(jsonb_build_object('product_id', product_id, 'size', size, 'quantity', quantity))
          from public.order_items where order_id = p_order), '[]'::jsonb));
    elsif v_payment = 'paid' then
      -- Paid stock was already deducted; release_stock would double-reserve it.
      perform public.restock_order_items(p_order);
    end if;
  end if;
  insert into public.order_events (order_id, status, note, created_by)
    values (p_order, p_status, left(coalesce(p_note, ''), 1000), (select auth.uid()));
  perform public.log_admin_action('order_status', p_order::text, jsonb_build_object('from', v_old, 'to', p_status));
end;
$$;

create or replace function public.admin_set_order_tracking(p_order uuid, p_awb text, p_courier text, p_url text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.admin_has_role(array['owner','manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_url <> '' and p_url !~* '^https?://' then raise exception 'INVALID_TRACKING_URL'; end if;
  update public.orders
     set awb = left(coalesce(p_awb, ''), 80),
         courier = left(coalesce(p_courier, ''), 80),
         tracking_url = left(coalesce(p_url, ''), 500)
   where id = p_order;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  insert into public.order_events (order_id, status, note, created_by)
    values (p_order, null, left('Tracking added: ' || coalesce(p_courier, '') || ' ' || coalesce(p_awb, ''), 1000), (select auth.uid()));
end;
$$;
revoke all on function public.admin_set_order_tracking(uuid, text, text, text) from public, anon;
grant execute on function public.admin_set_order_tracking(uuid, text, text, text) to authenticated;

create or replace function public.admin_mark_cod_paid(p_order uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_payment text; v_provider text; v_status text;
begin
  if not public.admin_has_role(array['owner','manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  select payment_status, payment_provider, status into v_payment, v_provider, v_status
    from public.orders where id = p_order for update;
  if not found or v_provider <> 'cod' or v_payment <> 'unpaid'
     or v_status in ('cancelled', 'refunded') then
    raise exception 'ORDER_NOT_ELIGIBLE';
  end if;
  update public.orders set payment_status = 'paid' where id = p_order;
  perform public.fulfil_stock(p_order);
  insert into public.order_events (order_id, payment_status, note, created_by)
    values (p_order, 'paid', 'COD marked as paid.', (select auth.uid()));
end;
$$;
revoke all on function public.admin_mark_cod_paid(uuid) from public, anon;
grant execute on function public.admin_mark_cod_paid(uuid) to authenticated;

-- Service-only stock restore after a refund. Guarded against double restore. --
create or replace function public.restock_order_items(p_order uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_restocked boolean; v_payment text;
begin
  select restocked, payment_status into v_restocked, v_payment
    from public.orders where id = p_order for update;
  if not found or v_restocked or v_payment not in ('paid','refunded') then return false; end if;
  update public.product_variants v
     set stock = least(1000000, v.stock + i.quantity)
    from public.order_items i
   where i.order_id = p_order and v.product_id = i.product_id and v.size = i.size;
  update public.orders set restocked = true where id = p_order;
  return true;
end;
$$;
revoke all on function public.restock_order_items(uuid) from public, anon, authenticated;
grant execute on function public.restock_order_items(uuid) to service_role;

-- Inbox status, internal note and assignee -------------------------------------
create or replace function public.admin_set_inbox_item(p_table text, p_id uuid, p_status text, p_note text, p_assignee uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_table text; v_count integer;
begin
  if not public.admin_has_role(array['owner','manager','support']) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_table not in ('support_requests','contact_messages') then raise exception 'INVALID_TABLE'; end if;
  if p_status not in ('open','new','in_progress','resolved','closed') then raise exception 'INVALID_STATUS'; end if;
  v_table := p_table;
  execute format('update public.%I set status = $1, internal_note = $2, assignee = $3 where id = $4', v_table)
    using p_status, left(coalesce(p_note, ''), 3000), p_assignee, p_id;
  -- EXECUTE does not set FOUND; row_count is the only reliable check here.
  get diagnostics v_count = row_count;
  if v_count = 0 then raise exception 'ITEM_NOT_FOUND'; end if;
  perform public.log_admin_action('inbox_update', p_id::text, jsonb_build_object('table', v_table, 'status', p_status));
end;
$$;
revoke all on function public.admin_set_inbox_item(text, uuid, text, text, uuid) from public, anon;
grant execute on function public.admin_set_inbox_item(text, uuid, text, text, uuid) to authenticated;

-- Notes on verification: no live Supabase project was available, so every RPC
-- above is UNTESTED against a real database.
