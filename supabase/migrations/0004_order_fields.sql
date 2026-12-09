-- Checkout totals and fulfilment metadata. Trusted Edge Functions write these;
-- browsers only receive SELECT and a narrow fulfilment-status UPDATE.

alter table public.orders
  add column if not exists subtotal_paise bigint not null default 0 check (subtotal_paise >= 0),
  add column if not exists discount_paise bigint not null default 0 check (discount_paise >= 0),
  add column if not exists shipping_paise bigint not null default 0 check (shipping_paise >= 0),
  add column if not exists tax_paise bigint not null default 0 check (tax_paise >= 0),
  add column if not exists coupon_code text,
  add column if not exists payment_provider text not null default 'razorpay' check (payment_provider in ('razorpay','cod')),
  add column if not exists razorpay_order_id text,
  add column if not exists razorpay_payment_id text,
  add column if not exists awb text,
  add column if not exists tracking_url text,
  add column if not exists cancelled_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

update public.orders set subtotal_paise = total_paise where subtotal_paise = 0 and total_paise > 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'orders_total_matches_components') then
    alter table public.orders add constraint orders_total_matches_components
      check (total_paise = subtotal_paise - discount_paise + shipping_paise + tax_paise);
  end if;
end $$;

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create index if not exists orders_status_created_idx on public.orders (status, created_at desc);
create unique index if not exists orders_razorpay_order_id_idx on public.orders (razorpay_order_id) where razorpay_order_id is not null;
create index if not exists orders_phone_idx on public.orders (phone);
create index if not exists orders_email_idx on public.orders (email);
