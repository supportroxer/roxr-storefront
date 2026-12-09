-- Phase 4: atomic catalog saves, cascade-safe append-only audit, newsletter
-- unsubscribe, accurate dashboard revenue, and expanded storefront settings.

-- One product + all variants in a single transaction.
create or replace function public.admin_save_product(p_product jsonb, p_stocks jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_id text;
begin
  if not public.admin_has_role(array['owner', 'manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_product is null or jsonb_typeof(p_product) <> 'object' then raise exception 'INVALID_PRODUCT'; end if;
  v_id := coalesce(nullif(p_product->>'id', ''), '');
  if v_id = '' then raise exception 'INVALID_PRODUCT_ID'; end if;

  insert into public.products (
    id, name, price_paise, compare_at_paise, tag, gender, fit, colors, images,
    badge, description, slug, published, archived, seo_title, seo_description,
    sku, stock
  ) values (
    v_id,
    coalesce(nullif(p_product->>'name', ''), 'Untitled product'),
    coalesce((p_product->>'price_paise')::bigint, 0),
    coalesce((p_product->>'compare_at_paise')::bigint, 0),
    coalesce(p_product->>'tag', ''),
    coalesce(p_product->>'gender', 'Unisex'),
    coalesce(p_product->>'fit', ''),
    coalesce(array(select jsonb_array_elements_text(coalesce(p_product->'colors', '[]'::jsonb))), '{}'::text[]),
    coalesce(array(select jsonb_array_elements_text(coalesce(p_product->'images', '[]'::jsonb))), '{}'::text[]),
    coalesce(p_product->>'badge', ''),
    coalesce(p_product->>'description', ''),
    nullif(p_product->>'slug', ''),
    coalesce((p_product->>'published')::boolean, true),
    coalesce((p_product->>'archived')::boolean, false),
    coalesce(p_product->>'seo_title', ''),
    coalesce(p_product->>'seo_description', ''),
    coalesce(p_product->>'sku', ''),
    coalesce((p_product->>'stock')::integer, 0)
  )
  on conflict (id) do update set
    name = excluded.name,
    price_paise = excluded.price_paise,
    compare_at_paise = excluded.compare_at_paise,
    tag = excluded.tag,
    gender = excluded.gender,
    fit = excluded.fit,
    colors = excluded.colors,
    images = excluded.images,
    badge = excluded.badge,
    description = excluded.description,
    slug = excluded.slug,
    published = excluded.published,
    archived = excluded.archived,
    seo_title = excluded.seo_title,
    seo_description = excluded.seo_description,
    sku = excluded.sku,
    stock = excluded.stock;

  perform public.set_product_variants(v_id, coalesce(p_stocks, '{}'::jsonb));
end;
$$;
revoke all on function public.admin_save_product(jsonb, jsonb) from public, anon;
grant execute on function public.admin_save_product(jsonb, jsonb) to authenticated;

-- Cascade-safe append-only guard: FK ON DELETE SET NULL on actor remains legal.
alter table public.admin_audit_log alter column actor drop not null;
alter table public.admin_audit_log drop constraint if exists admin_audit_log_actor_fkey;
alter table public.admin_audit_log
  add constraint admin_audit_log_actor_fkey
  foreign key (actor) references auth.users(id) on delete set null;

create or replace function public.reject_audit_mutation()
returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE'
     and pg_trigger_depth() > 1
     and old.actor is not null
     and new.actor is null
     and (to_jsonb(old) - 'actor') = (to_jsonb(new) - 'actor')
  then
    return new;
  end if;
  raise exception 'ADMIN_AUDIT_LOG_IS_APPEND_ONLY';
end;
$$;
drop trigger if exists admin_audit_log_append_only on public.admin_audit_log;
create trigger admin_audit_log_append_only before update or delete on public.admin_audit_log
  for each row execute function public.reject_audit_mutation();

-- Unsubscribe remains history; re-subscribe support can clear this timestamp.
alter table public.newsletter_subscribers add column if not exists unsubscribed_at timestamptz;

-- Cancelled and refunded orders neither count as revenue nor orders.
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
    from public.orders
   where created_at >= v_from
     and status not in ('cancelled','refunded')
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
         and o.status not in ('cancelled','refunded')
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
        left join public.orders o
               on o.created_at >= gs
              and o.created_at < gs + interval '1 day'
              and o.status not in ('cancelled','refunded')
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
revoke all on function public.admin_dashboard(text, integer) from public, anon;
grant execute on function public.admin_dashboard(text, integer) to authenticated;
