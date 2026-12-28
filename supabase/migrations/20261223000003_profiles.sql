create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  nama_lengkap text not null,
  nik text not null unique,
  alamat text not null,
  rt_id uuid references public.rt(id),
  rw_id uuid references public.rw(id),
  role public.user_role not null default 'warga',
  no_hp text,
  created_at timestamptz not null default now(),
  constraint profiles_nik_format check (nik ~ '^[0-9]{16}$'),
  constraint profiles_role_wilayah_check check (
    (role = 'warga' and rt_id is not null and rw_id is not null)
    or (role = 'admin_rt' and rt_id is not null)
    or (role = 'admin_rw' and rw_id is not null)
    or (role = 'admin_pusat')
  )
);

create index if not exists profiles_rt_id_idx on public.profiles (rt_id);
create index if not exists profiles_rw_id_idx on public.profiles (rw_id);
create index if not exists profiles_role_idx on public.profiles (role);
