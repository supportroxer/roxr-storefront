-- Products move from a single jsonb blob to queryable, constrained columns.
-- Existing rows are backfilled first, then the legacy column is dropped.

alter table public.products
  add column if not exists name text,
  add column if not exists price_paise bigint,
  add column if not exists stock integer not null default 0,
  add column if not exists gender text not null default 'Unisex',
  add column if not exists tag text not null default '',
  add column if not exists fit text not null default '',
  add column if not exists colors text[] not null default '{}',
  add column if not exists images text[] not null default '{}',
  add column if not exists badge text not null default '',
  add column if not exists slug text,
  add column if not exists description text not null default '';

update public.products set
  name = coalesce(nullif(name, ''), data->>'name', 'Untitled product'),
  price_paise = coalesce(
    price_paise,
    case when data->>'price' ~ '^[0-9]+(\.[0-9]+)?$' then round((data->>'price')::numeric * 100)::bigint else 0 end
  ),
  stock = case when stock = 0 and data->>'stock' ~ '^[0-9]+$' then (data->>'stock')::integer else stock end,
  gender = case when gender = 'Unisex' then coalesce(data->>'gender', 'Unisex') else gender end,
  tag = case when tag = '' then coalesce(data->>'tag', '') else tag end,
  fit = case when fit = '' then coalesce(data->>'fit', '') else fit end,
  badge = case when badge = '' then coalesce(data->>'badge', '') else badge end,
  colors = case
    when cardinality(colors) = 0 and jsonb_typeof(data->'colors') = 'array'
      then array(select jsonb_array_elements_text(data->'colors'))
    else colors end,
  images = case
    when cardinality(images) = 0 and jsonb_typeof(data->'images') = 'array'
      then array(select jsonb_array_elements_text(data->'images'))
    when cardinality(images) = 0 and data->>'image' is not null
      then array[data->>'image']
    else images end,
  slug = coalesce(slug, regexp_replace(lower(coalesce(data->>'name', 'product')), '[^a-z0-9]+', '-', 'g') || '-' || id)
where name is null or name = '' or price_paise is null;

alter table public.products alter column name set not null;
alter table public.products alter column price_paise set not null;
alter table public.products alter column name set default 'Untitled product';
alter table public.products alter column price_paise set default 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_price_paise_nonnegative') then
    alter table public.products add constraint products_price_paise_nonnegative check (price_paise >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_stock_nonnegative') then
    alter table public.products add constraint products_stock_nonnegative check (stock >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_gender_valid') then
    alter table public.products add constraint products_gender_valid check (gender in ('Men','Women','Unisex'));
  end if;
end $$;

create unique index if not exists products_slug_idx on public.products (slug) where slug is not null;
create index if not exists products_published_idx on public.products (published, updated_at desc);

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products drop column if exists data;
