-- Public read, admin-only write. Maximum upload size: 5 MB.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "ROXR public product images" on storage.objects;
create policy "ROXR public product images" on storage.objects
  for select to public using (bucket_id = 'product-images');

drop policy if exists "ROXR admins upload product images" on storage.objects;
create policy "ROXR admins upload product images" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'product-images' and public.is_admin()
  );

drop policy if exists "ROXR admins edit product images" on storage.objects;
create policy "ROXR admins edit product images" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "ROXR admins delete product images" on storage.objects;
create policy "ROXR admins delete product images" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());
