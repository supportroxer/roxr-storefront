-- Last-owner protection for admin_users.
-- Atomic backstop for the admin-users Edge Function and any direct table
-- writes: concurrent demotions/removals are serialized with a
-- transaction-scoped advisory lock, so the owner count check and the
-- mutation it guards cannot race. Apply after 0012.

create or replace function public.guard_last_owner()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_owners integer;
begin
  perform pg_advisory_xact_lock(hashtext('admin_users_last_owner_guard')::bigint);

  if tg_op = 'UPDATE' and old.role = 'owner' and new.role <> 'owner' then
    select count(*) into v_owners from public.admin_users where role = 'owner';
    if v_owners <= 1 then raise exception 'LAST_OWNER_PROTECTED'; end if;
    return new;
  end if;

  if tg_op = 'DELETE' and old.role = 'owner' then
    select count(*) into v_owners from public.admin_users where role = 'owner';
    if v_owners <= 1 then raise exception 'LAST_OWNER_PROTECTED'; end if;
    return old;
  end if;

  if tg_op = 'UPDATE' then return new; end if;
  return old;
end;
$$;

drop trigger if exists admin_users_guard_last_owner on public.admin_users;
create trigger admin_users_guard_last_owner
  before update or delete on public.admin_users
  for each row execute function public.guard_last_owner();
