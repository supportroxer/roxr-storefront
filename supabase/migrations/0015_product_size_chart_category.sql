-- Explicit size-chart category for the Smart Size Finder.
-- This migration is repository-only in this task: do not apply to production
-- without a separate approved release. Existing products are intentionally
-- left NULL until an owner/manager assigns a verified chart in Admin.

alter table public.products
  add column if not exists size_chart_category text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'products_size_chart_category_valid'
  ) then
    alter table public.products
      add constraint products_size_chart_category_valid
      check (
        size_chart_category is null
        or size_chart_category in (
          'mens_polo_regular',
          'mens_round_neck_regular',
          'mens_oversized',
          'mens_drop_shoulder',
          'mens_french_terry',
          'womens_regular_round_neck',
          'womens_oversized',
          'womens_drop_shoulder',
          'womens_crop_top'
        )
      );
  end if;
end $$;

create index if not exists products_size_chart_category_idx
  on public.products (size_chart_category)
  where size_chart_category is not null;

-- Keep atomic admin product saves able to persist the explicit chart key.
create or replace function public.admin_save_product(p_product jsonb, p_stocks jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_id text;
  v_chart text;
begin
  if not public.admin_has_role(array['owner', 'manager']) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_product is null or jsonb_typeof(p_product) <> 'object' then raise exception 'INVALID_PRODUCT'; end if;
  v_id := coalesce(nullif(p_product->>'id', ''), '');
  if v_id = '' then raise exception 'INVALID_PRODUCT_ID'; end if;

  v_chart := nullif(p_product->>'size_chart_category', '');
  if v_chart is not null and v_chart not in (
    'mens_polo_regular',
    'mens_round_neck_regular',
    'mens_oversized',
    'mens_drop_shoulder',
    'mens_french_terry',
    'womens_regular_round_neck',
    'womens_oversized',
    'womens_drop_shoulder',
    'womens_crop_top'
  ) then
    raise exception 'INVALID_SIZE_CHART_CATEGORY';
  end if;

  insert into public.products (
    id, name, price_paise, compare_at_paise, tag, gender, fit, colors, images,
    badge, description, slug, published, archived, seo_title, seo_description,
    sku, stock, size_chart_category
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
    coalesce((p_product->>'stock')::integer, 0),
    v_chart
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
    stock = excluded.stock,
    size_chart_category = excluded.size_chart_category;

  perform public.set_product_variants(v_id, coalesce(p_stocks, '{}'::jsonb));
end;
$$;

revoke all on function public.admin_save_product(jsonb, jsonb) from public, anon;
grant execute on function public.admin_save_product(jsonb, jsonb) to authenticated;
