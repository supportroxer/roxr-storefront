-- Per-size inventory. products.stock is derived from available variant stock,
-- so the storefront and admin can never disagree about what is sellable.

create table if not exists public.product_variants (
  id bigint generated always as identity primary key,
  product_id text not null references public.products(id) on delete cascade,
  size text not null check (size in ('S','M','L','XL','XXL')),
  stock integer not null default 0 check (stock >= 0),
  reserved integer not null default 0 check (reserved >= 0),
  check (reserved <= stock),
  unique (product_id, size)
);
create index if not exists product_variants_product_idx on public.product_variants (product_id);

create or replace function public.sync_product_stock()
returns trigger language plpgsql security definer set search_path = public as $$
declare target text;
begin
  if tg_op = 'DELETE' then
    target := old.product_id;
  else
    target := new.product_id;
  end if;
  update public.products
     set stock = coalesce((select sum(stock - reserved) from public.product_variants where product_id = target), 0)
   where id = target;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists product_variants_sync_stock on public.product_variants;
create trigger product_variants_sync_stock after insert or update or delete on public.product_variants
  for each row execute function public.sync_product_stock();

create or replace function public.create_product_variants()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  available integer := greatest(0, new.stock);
  base integer := available / 5;
  remainder integer := available % 5;
begin
  insert into public.product_variants (product_id, size, stock) values
    (new.id,'S', base + case when remainder >= 1 then 1 else 0 end),
    (new.id,'M', base + case when remainder >= 2 then 1 else 0 end),
    (new.id,'L', base + case when remainder >= 3 then 1 else 0 end),
    (new.id,'XL', base + case when remainder >= 4 then 1 else 0 end),
    (new.id,'XXL', base)
  on conflict (product_id, size) do nothing;
  return new;
end;
$$;

drop trigger if exists products_create_variants on public.products;
create trigger products_create_variants after insert on public.products
  for each row execute function public.create_product_variants();

alter table public.product_variants enable row level security;
grant select on public.product_variants to anon, authenticated;
grant insert, update, delete on public.product_variants to authenticated;
drop policy if exists "Public read variants of published products" on public.product_variants;
create policy "Public read variants of published products" on public.product_variants
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and p.published)
  );
drop policy if exists "Admins manage variants" on public.product_variants;
create policy "Admins manage variants" on public.product_variants for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
