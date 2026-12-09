-- Trusted admin operations: atomic stock, status history, inbox and audit trail.
-- Browsers get EXECUTE only on functions that re-check admin membership.

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor uuid not null references auth.users(id) on delete set null,
  action text not null check (length(action) between 1 and 80),
  target text not null default '' check (length(target) <= 160),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
alter table public.admin_audit_log enable row level security;
grant select on public.admin_audit_log to authenticated;
drop policy if exists "Admins read audit log" on public.admin_audit_log;
create policy "Admins read audit log" on public.admin_audit_log
  for select to authenticated using (public.is_admin());

create or replace function public.log_admin_action(p_action text, p_target text default '', p_detail jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'NOT_AUTHORIZED'; end if;
  insert into public.admin_audit_log (actor, action, target, detail)
  values ((select auth.uid()), left(p_action, 80), left(coalesce(p_target, ''), 160), coalesce(p_detail, '{}'::jsonb));
end;
$$;

-- Writes stock only. Reserved units are owned by checkout and are never reset here.
create or replace function public.set_product_variants(p_product_id text, p_stocks jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare item record; amount integer;
begin
  if not public.is_admin() then raise exception 'NOT_AUTHORIZED'; end if;
  if jsonb_typeof(p_stocks) <> 'object' then raise exception 'INVALID_STOCK'; end if;
  if not exists (select 1 from public.products where id = p_product_id) then raise exception 'PRODUCT_NOT_FOUND'; end if;
  for item in select key, value from jsonb_each(p_stocks) loop
    if item.key not in ('S','M','L','XL','XXL') then raise exception 'INVALID_SIZE'; end if;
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
  if not public.is_admin() then raise exception 'NOT_AUTHORIZED'; end if;
  if p_size not in ('S','M','L','XL','XXL') or p_delta = 0 or abs(p_delta) > 1000 then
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
  if not public.is_admin() then raise exception 'NOT_AUTHORIZED'; end if;
  if p_status not in ('pending','confirmed','shipped','delivered','cancelled') then raise exception 'INVALID_STATUS'; end if;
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
  if not public.is_admin() then raise exception 'NOT_AUTHORIZED'; end if;
  if p_status not in ('open','closed') then raise exception 'INVALID_STATUS'; end if;
  update public.support_requests set status = p_status where id = p_id;
  if not found then raise exception 'REQUEST_NOT_FOUND'; end if;
  perform public.log_admin_action('support_status', p_id::text, jsonb_build_object('status', p_status));
end;
$$;

create or replace function public.set_contact_status(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'NOT_AUTHORIZED'; end if;
  if p_status not in ('open','closed') then raise exception 'INVALID_STATUS'; end if;
  update public.contact_messages set status = p_status where id = p_id;
  if not found then raise exception 'MESSAGE_NOT_FOUND'; end if;
  perform public.log_admin_action('contact_status', p_id::text, jsonb_build_object('status', p_status));
end;
$$;

revoke all on function public.log_admin_action(text, text, jsonb) from public, anon;
revoke all on function public.set_product_variants(text, jsonb) from public, anon;
revoke all on function public.adjust_product_stock(text, text, integer) from public, anon;
revoke all on function public.set_order_status(uuid, text, text) from public, anon;
revoke all on function public.set_support_status(uuid, text) from public, anon;
revoke all on function public.set_contact_status(uuid, text) from public, anon;
grant execute on function public.log_admin_action(text, text, jsonb) to authenticated;
grant execute on function public.set_product_variants(text, jsonb) to authenticated;
grant execute on function public.adjust_product_stock(text, text, integer) to authenticated;
grant execute on function public.set_order_status(uuid, text, text) to authenticated;
grant execute on function public.set_support_status(uuid, text) to authenticated;
grant execute on function public.set_contact_status(uuid, text) to authenticated;
