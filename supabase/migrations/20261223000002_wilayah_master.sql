create table if not exists public.rw (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  nama text not null,
  constraint rw_kode_format check (kode ~ '^RW [0-9]{2}$')
);

create table if not exists public.rt (
  id uuid primary key default gen_random_uuid(),
  rw_id uuid not null references public.rw(id),
  kode text not null unique,
  nama text not null,
  constraint rt_kode_format check (kode ~ '^RT [0-9]{3}$')
);

create index if not exists rt_rw_id_idx on public.rt (rw_id);

insert into public.rw (id, kode, nama)
values
  ('11111111-1111-4111-8111-111111111101', 'RW 01', 'RW 01'),
  ('11111111-1111-4111-8111-111111111102', 'RW 02', 'RW 02')
on conflict (kode) do update
set nama = excluded.nama;

insert into public.rt (id, rw_id, kode, nama)
select v.id, rw.id, v.kode, v.nama
from (
  values
    ('22222222-2222-4222-8222-222222222201'::uuid, 'RW 01', 'RT 001', 'RT 001'),
    ('22222222-2222-4222-8222-222222222202'::uuid, 'RW 01', 'RT 002', 'RT 002'),
    ('22222222-2222-4222-8222-222222222203'::uuid, 'RW 02', 'RT 003', 'RT 003'),
    ('22222222-2222-4222-8222-222222222204'::uuid, 'RW 02', 'RT 004', 'RT 004')
) as v(id, rw_kode, kode, nama)
join public.rw rw on rw.kode = v.rw_kode
on conflict (kode) do update
set rw_id = excluded.rw_id, nama = excluded.nama;
