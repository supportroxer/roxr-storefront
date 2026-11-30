-- Server-only stock primitives and checkout identifiers. Browser roles get no
-- EXECUTE on these functions; Edge Functions use the service role.

alter table public.orders
  add column if not exists reference text,
  add column if not exists idempotency_key text;

update public.orders
   set reference = 'ROXR-' || upper(substr(replace(id::text, '-', ''), 1, 8))
 where reference is null;

create unique index if not exists orders_reference_idx on public.orders (reference) where reference is not null;
create unique index if not exists orders_idempotency_key_idx on public.orders (idempotency_key) where idempotency_key is not null;

create or replace function public.set_order_reference()
returns trigger language plpgsql as $$
begin
  new.reference := 'ROXR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  return new;
end;
$$;

drop trigger if exists orders_set_reference on public.orders;
create trigger orders_set_reference before insert on public.orders
  for each row when (new.reference is null)
  execute function public.set_order_reference();

-- items: [{"product_id":"1","size":"M","quantity":2}, ...]
create or replace function public.reserve_stock(items jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare item jsonb;
begin
  for item in select * from jsonb_array_elements(items) loop
    update public.product_variants v
       set reserved = reserved + (item->>'quantity')::integer
     where v.product_id = item->>'product_id'
       and v.size = item->>'size'
       and v.stock - v.reserved >= (item->>'quantity')::integer;
    if not found then
      raise exception 'INSUFFICIENT_STOCK: % %', item->>'product_id', item->>'size';
    end if;
  end loop;
end;
$$;

create or replace function public.release_stock(items jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare item jsonb;
begin
  for item in select * from jsonb_array_elements(items) loop
    update public.product_variants
       set reserved = greatest(0, reserved - (item->>'quantity')::integer)
     where product_id = item->>'product_id' and size = item->>'size';
  end loop;
end;
$$;

-- Paid orders permanently remove the reserved units from sellable stock.
create or replace function public.fulfil_stock(p_order uuid)
returns void language plpgsql security definer set search_path = public as $$
declare item record;
begin
  for item in select product_id, size, quantity from public.order_items where order_id = p_order loop
    update public.product_variants
       set stock = greatest(0, stock - item.quantity),
           reserved = greatest(0, reserved - item.quantity)
     where product_id = item.product_id and size = item.size;
  end loop;
end;
$$;

revoke all on function public.reserve_stock(jsonb) from public, anon, authenticated;
revoke all on function public.release_stock(jsonb) from public, anon, authenticated;
revoke all on function public.fulfil_stock(uuid) from public, anon, authenticated;
grant execute on function public.reserve_stock(jsonb) to service_role;
grant execute on function public.release_stock(jsonb) to service_role;
grant execute on function public.fulfil_stock(uuid) to service_role;
