-- Manual RLS regression checks. Run in the Supabase SQL editor after migrations
-- and seed.sql. Each block rolls back, so it does not change store data.
-- Expected result: five RLS NOTICE lines and no exception.

-- 1. Anonymous visitors cannot write the catalog, settings or coupons.
begin;
set local role anon;
set local "request.jwt.claims" = '{}';
do $$
begin
  begin
    insert into public.products (id, name, price_paise) values ('rls-check', 'x', 100);
    raise exception using message = 'FAIL: anon inserted a product', errcode = 'P0001';
  exception when insufficient_privilege then null;
            when others then if sqlstate <> 'P0001' then raise; end if;
  end;
  begin
    insert into public.store_settings (id, data) values ('storefront', '{}'::jsonb);
    raise exception using message = 'FAIL: anon wrote store settings', errcode = 'P0001';
  exception when insufficient_privilege then null;
            when others then if sqlstate <> 'P0001' then raise; end if;
  end;
  begin
    insert into public.coupons (code, type, value) values ('RLSCHECK', 'flat', 100);
    raise exception using message = 'FAIL: anon created a coupon', errcode = 'P0001';
  exception when insufficient_privilege then null;
            when others then if sqlstate <> 'P0001' then raise; end if;
  end;
  raise notice 'PASS: anon cannot write catalog, settings or coupons';
end $$;
rollback;

-- 2. A signed-in non-admin customer cannot write admin-owned tables.
begin;
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';
do $$
begin
  begin
    insert into public.products (id, name, price_paise) values ('rls-check', 'x', 100);
    raise exception using message = 'FAIL: customer inserted a product', errcode = 'P0001';
  exception when insufficient_privilege then null;
            when others then if sqlstate <> 'P0001' then raise; end if;
  end;
  begin
    update public.store_settings set data = '{}'::jsonb where id = 'storefront';
    raise exception using message = 'FAIL: customer changed store settings', errcode = 'P0001';
  exception when insufficient_privilege then null;
            when others then if sqlstate <> 'P0001' then raise; end if;
  end;
  begin
    insert into public.product_variants (product_id, size, stock) values ('1', 'S', 99);
    raise exception using message = 'FAIL: customer changed stock', errcode = 'P0001';
  exception when insufficient_privilege then null;
            when others then if sqlstate <> 'P0001' then raise; end if;
  end;
  begin
    insert into public.orders (customer_id, customer_name, email, phone, delivery_address, items, total_paise)
    values ('00000000-0000-0000-0000-000000000001', 'x', 'x@example.com', '9999999999', '{}'::jsonb, '[]'::jsonb, 100);
    raise exception using message = 'FAIL: customer inserted an order directly', errcode = 'P0001';
  exception when insufficient_privilege then null;
            when others then if sqlstate <> 'P0001' then raise; end if;
  end;
  if public.is_admin() then raise exception using message = 'FAIL: customer is an admin', errcode = 'P0001'; end if;
  raise notice 'PASS: customer cannot write catalog, stock, settings or orders';
end $$;
rollback;

-- 3. Customers can read published products but not hidden ones.
begin;
insert into public.products (id, name, price_paise, published) values ('rls-hidden-check', 'Hidden test item', 100, false);
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';
do $$
declare found integer;
begin
  select count(*) into found from public.products where id = 'rls-hidden-check';
  if found > 0 then raise exception using message = 'FAIL: customer can read an unpublished product', errcode = 'P0001'; end if;
  select count(*) into found from public.products where published;
  if found = 0 then raise exception using message = 'FAIL: customer cannot read published products', errcode = 'P0001'; end if;
  raise notice 'PASS: catalog visibility is correct';
end $$;
rollback;

-- 4. Subscriber lists and messages are not readable from a browser.
begin;
set local role anon;
set local "request.jwt.claims" = '{}';
do $$
declare found integer;
begin
  begin
    select count(*) into found from public.newsletter_subscribers;
    raise exception using message = 'FAIL: anon can read subscribers', errcode = 'P0001';
  exception when insufficient_privilege then null;
            when others then if sqlstate <> 'P0001' then raise; end if;
  end;
  begin
    select count(*) into found from public.contact_messages;
    raise exception using message = 'FAIL: anon can read contact messages', errcode = 'P0001';
  exception when insufficient_privilege then null;
            when others then if sqlstate <> 'P0001' then raise; end if;
  end;
  raise notice 'PASS: private inbox data is not publicly readable';
end $$;
rollback;
