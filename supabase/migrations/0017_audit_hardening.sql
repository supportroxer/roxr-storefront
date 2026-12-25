-- Audit hardening (ponytail audit 2026-12-25):
-- 1. admin_dashboard: restore the cancelled/refunded revenue exclusion that
--    0016 dropped (see 0012 lines 119-152).
-- 2. Scoped idempotency: unique (customer_id, idempotency_key) instead of a
--    global key, so one customer's key can never replay another's order.
-- 3. create_order_atomic: order + items + coupon redemption + stock
--    reservation in ONE transaction (no orphan half-written orders).
-- 4. check_order_rate_limit: atomic per-customer limiter (advisory lock).
-- 5. expire_stale_orders: releases abandoned pending/unpaid reservations;
--    called lazily at the top of both checkout Edge Functions.
-- 6. set_order_status: admin-cancelled unpaid orders also release the coupon
--    (customer cancel already did; admin path in 0011 did not).
-- Rollback: re-run 0016 (dashboard), 0011 (set_order_status); drop the new
-- functions/index; restore the global idempotency index from 0007.

-- 1) Dashboard: revenue/orders exclude cancelled & refunded ------------------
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
  if not public.admin_has_role(array['owner', 'manager']) then raise exception 'NOT_AUTHORIZED'; end if;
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
    from public.orders
   where created_at >= v_from
     and status not in ('cancelled', 'refunded')
     and payment_status <> 'refunded';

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
         and o.status not in ('cancelled', 'refunded')
         and o.payment_status <> 'refunded'
       group by 1
       order by revenue desc
       limit 5
    ) ranked;

  select coalesce(jsonb_agg(jsonb_build_object('date', to_char(day, 'YYYY-MM-DD'), 'orders', total) order by day), '[]'::jsonb)
    into v_chart
    from (
      select gs::date as day, count(o.id) as total
        from generate_series(v_from::timestamp, now()::timestamp, interval '1 day') gs
        left join public.orders o on o.created_at >= gs
         and o.created_at < gs + interval '1 day'
         and o.status not in ('cancelled', 'refunded')
         and o.payment_status <> 'refunded'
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

-- 2) Scoped idempotency -------------------------------------------------------
drop index if exists public.orders_idempotency_key_idx;
create unique index if not exists orders_customer_idempotency_idx
  on public.orders (customer_id, idempotency_key) where idempotency_key is not null;

-- 3) Atomic order creation -----------------------------------------------------
-- One transaction: claim the coupon (redeem_coupon), insert the order and
-- its items, reserve stock. Any failure rolls back everything, so callers
-- need no compensating deletes/releases. The caller computes totals via
-- buildQuote WITHOUT redeeming (coupon read-only there); discount_paise in
-- p_order is that computed value, and redeem_coupon here is the atomic
-- claim — if the coupon was exhausted meanwhile it raises INVALID_COUPON
-- and the whole order aborts instead of double-counting used_count.
create or replace function public.create_order_atomic(p_order jsonb, p_items jsonb, p_reserve jsonb)
returns public.orders language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
  v_coupon text := nullif(p_order->>'coupon_code', '');
begin
  if v_coupon is not null then
    perform public.redeem_coupon(v_coupon, coalesce((p_order->>'subtotal_paise')::bigint, 0));
  end if;

  insert into public.orders (
    customer_id, customer_name, email, phone, delivery_address, items,
    subtotal_paise, discount_paise, coupon_code, shipping_paise, tax_paise,
    total_paise, payment_provider, razorpay_order_id, idempotency_key,
    status, payment_status
  ) values (
    (p_order->>'customer_id')::uuid,
    p_order->>'customer_name',
    p_order->>'email',
    p_order->>'phone',
    coalesce(p_order->'delivery_address', '{}'::jsonb),
    coalesce(p_order->'items', '[]'::jsonb),
    coalesce((p_order->>'subtotal_paise')::bigint, 0),
    coalesce((p_order->>'discount_paise')::bigint, 0),
    v_coupon,
    coalesce((p_order->>'shipping_paise')::bigint, 0),
    coalesce((p_order->>'tax_paise')::bigint, 0),
    coalesce((p_order->>'total_paise')::bigint, 0),
    coalesce(p_order->>'payment_provider', 'cod'),
    nullif(p_order->>'razorpay_order_id', ''),
    nullif(p_order->>'idempotency_key', ''),
    'pending', 'unpaid'
  )
  returning * into v_order;

  insert into public.order_items (order_id, product_id, name, size, colour, unit_price_paise, quantity, line_total_paise)
  select v_order.id, i->>'product_id', i->>'name', i->>'size', coalesce(i->>'colour', ''),
         (i->>'unit_price_paise')::bigint, (i->>'quantity')::integer, (i->>'line_total_paise')::bigint
    from jsonb_array_elements(p_items) i;

  perform public.reserve_stock(p_reserve);

  insert into public.order_events (order_id, status, payment_status, note)
  values (v_order.id, 'pending', 'unpaid',
    case when v_order.payment_provider = 'cod'
      then 'Cash on delivery order received.' || case when v_coupon is not null then ' Coupon ' || v_coupon || ' applied.' else '' end
      else 'Order created; awaiting payment.' || case when v_coupon is not null then ' Coupon ' || v_coupon || ' applied.' else '' end
    end);
  return v_order;
end;
$$;
revoke all on function public.create_order_atomic(jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_order_atomic(jsonb, jsonb, jsonb) to service_role;

-- 4) Atomic rate limiter --------------------------------------------------------
create or replace function public.check_order_rate_limit(p_customer uuid, p_limit integer default 10, p_window interval default interval '1 hour')
returns void language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  perform pg_advisory_xact_lock(hashtext('roxr-order-rate:' || p_customer::text));
  select count(*) into v_count from public.orders
   where customer_id = p_customer and created_at >= now() - p_window;
  if v_count >= p_limit then raise exception 'RATE_LIMITED'; end if;
end;
$$;
revoke all on function public.check_order_rate_limit(uuid, integer, interval) from public, anon, authenticated;
grant execute on function public.check_order_rate_limit(uuid, integer, interval) to service_role;

-- 5) Reservation expiry (lazy; called from checkout Edge Functions) ----------
create or replace function public.expire_stale_orders(p_minutes integer default 30, p_batch integer default 20)
returns integer language plpgsql security definer set search_path = public as $$
declare r record; v_count integer := 0;
begin
  for r in
    select id from public.orders
     where status = 'pending' and payment_status = 'unpaid'
       and created_at < now() - make_interval(mins => greatest(1, coalesce(p_minutes, 30)))
     order by created_at limit greatest(1, coalesce(p_batch, 20))
       for update skip locked
  loop
    update public.orders set status = 'cancelled', cancelled_at = now() where id = r.id;
    perform public.release_stock(coalesce((
      select jsonb_agg(jsonb_build_object('product_id', product_id, 'size', size, 'quantity', quantity))
        from public.order_items where order_id = r.id), '[]'::jsonb));
    perform public.release_coupon((select coupon_code from public.orders where id = r.id));
    insert into public.order_events (order_id, status, note)
    values (r.id, 'cancelled', 'Reservation expired; order cancelled automatically.');
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.expire_stale_orders(integer, integer) from public, anon, authenticated;
grant execute on function public.expire_stale_orders(integer, integer) to service_role;

-- 2b) release_coupon param rename: unqualified `code` is ambiguous against
-- coupons.code when called from plpgsql (expire_stale_orders). Positional
-- SQL callers are unaffected; named rpc callers use p_code.
drop function if exists public.release_coupon(text);
create function public.release_coupon(p_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.coupons
     set used_count = greatest(0, used_count - 1)
   where upper(public.coupons.code) = upper(p_code);
end;
$$;
revoke all on function public.release_coupon(text) from public, anon, authenticated;
grant execute on function public.release_coupon(text) to service_role;

-- 6) Admin cancel also releases the coupon ------------------------------------
create or replace function public.set_order_status(p_order uuid, p_status text, p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare
  v_old text;
  v_payment text;
  v_coupon text;
  v_ok boolean;
begin
  if not public.admin_has_role(array['owner','manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_status not in ('pending','confirmed','packed','shipped','delivered','cancelled','returned','refunded') then
    raise exception 'INVALID_STATUS';
  end if;
  select status, payment_status, coupon_code into v_old, v_payment, v_coupon from public.orders where id = p_order for update;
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
      if v_coupon is not null and v_coupon <> '' then
        perform public.release_coupon(v_coupon);
      end if;
    elsif v_payment = 'paid' then
      perform public.restock_order_items(p_order);
    end if;
  end if;
  insert into public.order_events (order_id, status, note, created_by)
    values (p_order, p_status, left(coalesce(p_note, ''), 1000), (select auth.uid()));
  perform public.log_admin_action('order_status', p_order::text, jsonb_build_object('from', v_old, 'to', p_status));
end;
$$;
