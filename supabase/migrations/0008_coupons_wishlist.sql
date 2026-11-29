-- Atomic coupon redemption and per-customer wishlists.

create or replace function public.redeem_coupon(code text, subtotal bigint)
returns table(discount_paise bigint)
language plpgsql security definer set search_path = public as $$
declare coupon_type text; coupon_value bigint;
begin
  update public.coupons
     set used_count = used_count + 1
   where upper(public.coupons.code) = upper(code)
     and active
     and (expires_at is null or expires_at > now())
     and (max_uses is null or used_count < max_uses)
     and min_order_paise <= subtotal
  returning type, value into coupon_type, coupon_value;
  if not found then raise exception 'INVALID_COUPON'; end if;
  discount_paise := case
    when coupon_type = 'percent' then least(subtotal, round(subtotal * coupon_value / 100.0)::bigint)
    else least(subtotal, coupon_value)
  end;
  return next;
end;
$$;

revoke all on function public.redeem_coupon(text, bigint) from public, anon, authenticated;
grant execute on function public.redeem_coupon(text, bigint) to service_role;

-- Roll back a redemption when order creation fails after the coupon was used.
create or replace function public.release_coupon(code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.coupons
     set used_count = greatest(0, used_count - 1)
   where upper(public.coupons.code) = upper(code);
end;
$$;

revoke all on function public.release_coupon(text) from public, anon, authenticated;
grant execute on function public.release_coupon(text) to service_role;

create table if not exists public.wishlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
alter table public.wishlists enable row level security;
grant select, insert, delete on public.wishlists to authenticated;
drop policy if exists "Customers read own wishlist" on public.wishlists;
create policy "Customers read own wishlist" on public.wishlists
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Customers add to own wishlist" on public.wishlists;
create policy "Customers add to own wishlist" on public.wishlists
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Customers remove from own wishlist" on public.wishlists;
create policy "Customers remove from own wishlist" on public.wishlists
  for delete to authenticated using (user_id = (select auth.uid()));
