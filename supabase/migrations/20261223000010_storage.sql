create or replace function public.pengaduan_foto_boleh(p_name text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    split_part(p_name, '/', 1) = auth.uid()::text
    or exists (
      select 1 from public.pengaduan pg
      where pg.foto_path = p_name
        and public.boleh_akses_warga(pg.warga_id)
    )
$$;

revoke all on function public.pengaduan_foto_boleh(text) from public;
grant execute on function public.pengaduan_foto_boleh(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pengaduan-foto',
  'pengaduan-foto',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "pengaduan_foto_insert_pemilik" on storage.objects;
create policy "pengaduan_foto_insert_pemilik"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'pengaduan-foto'
  and split_part(name, '/', 1) = auth.uid()::text
  and split_part(name, '/', 2) <> ''
  and split_part(name, '/', 3) = ''
);

drop policy if exists "pengaduan_foto_select_boleh" on storage.objects;
create policy "pengaduan_foto_select_boleh"
on storage.objects for select to authenticated
using (
  bucket_id = 'pengaduan-foto'
  and public.pengaduan_foto_boleh(name)
);

drop policy if exists "pengaduan_foto_delete_pemilik" on storage.objects;
create policy "pengaduan_foto_delete_pemilik"
on storage.objects for delete to authenticated
using (
  bucket_id = 'pengaduan-foto'
  and split_part(name, '/', 1) = auth.uid()::text
);
