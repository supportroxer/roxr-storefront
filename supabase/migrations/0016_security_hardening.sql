-- Security hardening (audit 2026-12-22): activity renewal requires AAL2,
-- dashboard aggregates are owner/manager only server-side, audit log reads
-- are owner-only, and direct orders.status writes are revoked so status
-- transitions must go through the guarded set_order_status RPC.
-- No data changes. Rollback: re-run the 0010/0011 definitions of
-- admin_ping/admin_dashboard, restore the audit policy, and
-- `grant update (status) on public.orders to authenticated`.

create or replace function public.admin_ping()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.admin_users where user_id = (select auth.uid())) then
    return false;
  end if;
  -- Membership check above still succeeds for a pre-MFA (AAL1) session so the
  -- sign-in flow can prompt for the second factor, but the 30-minute activity
  -- window is only renewed by an AAL2 session.
  if coalesce((select auth.jwt()->>'aal'), 'aal1') = 'aal2' then
    insert into public.admin_activity (user_id, last_seen)
    values ((select auth.uid()), now())
    on conflict (user_id) do update set last_seen = excluded.last_seen;
  end if;
  return true;
end;
$$;

revoke all on function public.admin_ping() from public, anon;
grant execute on function public.admin_ping() to authenticated;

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

drop policy if exists "Admin roles read audit log" on public.admin_audit_log;
drop policy if exists "Owners read audit log" on public.admin_audit_log;
create policy "Owners read audit log" on public.admin_audit_log for select to authenticated
  using (public.admin_has_role(array['owner']));

revoke update (status) on public.orders from authenticated;
