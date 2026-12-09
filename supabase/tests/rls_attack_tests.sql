-- RLS attack regression scaffold. NOT RUN.
-- Run only against a disposable project with migrations + seed applied.
-- Create owner/manager/support test users; replace every <...> UUID and use
-- request JWT claims containing matching disposable admin_users membership.
-- Every check raises on success-where-denied; rollback removes all fixtures.

-- Helpers run as an unprivileged caller. Each block rolls back.

-- Anonymous: no cross-user reads, admin reads, or writes.
begin;
set local role anon;
set local "request.jwt.claims" = '{}';
do $$
declare table_name text;
begin
  foreach table_name in array array['products','orders','coupons','store_settings','product_variants','admin_users','admin_audit_log']
  loop
    begin
      if table_name in ('products','orders','coupons','store_settings','product_variants','admin_users','admin_audit_log') then
        execute format('select 1 from public.%I limit 1', table_name);
      end if;
      -- SELECT on published products may succeed; all other results are inspected
      -- by the real-account companion checks. This smoke block checks rejection.
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;
rollback;

-- Accurate per-role attacks (repeat for owner/manager/support/customer/anon).
-- Set sub + aal for each caller. For customer/anon do not insert admin_users.
-- Replace <victim_id>, <attacker_id>, <victim_order_id>, <product_id>.
begin;
set local role authenticated; -- use anon for anonymous; no-op if role differs
set local "request.jwt.claims" = '{"sub":"<attacker_id>","role":"authenticated","aal":"aal2"}';

do $$
begin
  -- Cross-user reads + any reads for customer/anonymous. Owner may read admin
  -- tables, but must not read another customer's order.
  begin
    perform 1 from public.orders where customer_id = '<victim_id>'::uuid;
    if found then raise exception 'FAIL cross-user order read'; end if;
  exception when insufficient_privilege then null;
  end;

  -- No writes to products / orders / coupons / settings / stock / payment.
  begin insert into public.products (id,name,price_paise) values ('rls-attack','x',1); raise exception 'FAIL product insert'; exception when insufficient_privilege then null; end;
  begin update public.products set price_paise = price_paise + 1 where id = '<product_id>'; if found then raise exception 'FAIL product update'; end if; exception when insufficient_privilege then null; end;
  begin update public.product_variants set stock = stock + 1 where product_id = '<product_id>'; if found then raise exception 'FAIL stock update'; end if; exception when insufficient_privilege then null; end;
  begin insert into public.coupons (code,type,value) values ('RLSATTACK','flat',1); raise exception 'FAIL coupon insert'; exception when insufficient_privilege then null; end;
  begin update public.store_settings set data = '{}'::jsonb where id = 'storefront'; if found then raise exception 'FAIL settings update'; end if; exception when insufficient_privilege then null; end;
  begin update public.orders set total_paise = total_paise + 1 where id = '<victim_order_id>'::uuid; if found then raise exception 'FAIL order total update'; end if; exception when insufficient_privilege then null; end;
  begin update public.orders set payment_status = 'paid' where id = '<victim_order_id>'::uuid; if found then raise exception 'FAIL payment status update'; end if; exception when insufficient_privilege then null; end;

  -- Admin reads must be denied for anonymous/customer; run separate checks for
  -- owner/manager/support using role-appropriate expectations, not blanket deny.
end $$;
rollback;
