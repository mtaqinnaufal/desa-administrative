create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists set_updated_at on public.surat_pengajuan;
create trigger set_updated_at
before update on public.surat_pengajuan
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.pengaduan;
create trigger set_updated_at
before update on public.pengaduan
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.bansos_program;
create trigger set_updated_at
before update on public.bansos_program
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.bansos_pendaftaran;
create trigger set_updated_at
before update on public.bansos_pendaftaran
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.aset;
create trigger set_updated_at
before update on public.aset
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.peminjaman_aset;
create trigger set_updated_at
before update on public.peminjaman_aset
for each row execute function public.set_updated_at();

create or replace function public.auth_role()
returns public.user_role
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.auth_rt_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select rt_id from public.profiles where id = auth.uid()
$$;

create or replace function public.auth_rw_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select rw_id from public.profiles where id = auth.uid()
$$;

create or replace function public.boleh_akses_warga(p_warga_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    p_warga_id = auth.uid()
    or public.auth_role() = 'admin_pusat'
    or (
      public.auth_role() = 'admin_rt'
      and exists (
        select 1 from public.profiles p
        where p.id = p_warga_id and p.rt_id = public.auth_rt_id()
      )
    )
    or (
      public.auth_role() = 'admin_rw'
      and exists (
        select 1 from public.profiles p
        where p.id = p_warga_id and p.rw_id = public.auth_rw_id()
      )
    )
$$;

create or replace function public.pengajuan_boleh_dibaca(
  p_jenis public.jenis_layanan,
  p_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case p_jenis
    when 'surat' then exists (
      select 1 from public.surat_pengajuan s
      where s.id = p_id and public.boleh_akses_warga(s.warga_id)
    )
    when 'pengaduan' then exists (
      select 1 from public.pengaduan pg
      where pg.id = p_id and public.boleh_akses_warga(pg.warga_id)
    )
    when 'bansos' then exists (
      select 1 from public.bansos_pendaftaran b
      where b.id = p_id and public.boleh_akses_warga(b.warga_id)
    )
    when 'aset' then exists (
      select 1 from public.peminjaman_aset pa
      where pa.id = p_id and public.boleh_akses_warga(pa.warga_id)
    )
    else false
  end
$$;

revoke all on function public.set_updated_at() from public;
revoke all on function public.auth_role() from public;
revoke all on function public.auth_rt_id() from public;
revoke all on function public.auth_rw_id() from public;
revoke all on function public.boleh_akses_warga(uuid) from public;
revoke all on function public.pengajuan_boleh_dibaca(public.jenis_layanan, uuid) from public;

grant execute on function public.auth_role() to authenticated;
grant execute on function public.auth_rt_id() to authenticated;
grant execute on function public.auth_rw_id() to authenticated;
grant execute on function public.boleh_akses_warga(uuid) to authenticated;
grant execute on function public.pengajuan_boleh_dibaca(public.jenis_layanan, uuid) to authenticated;

alter table public.rw enable row level security;
alter table public.rt enable row level security;
alter table public.profiles enable row level security;
alter table public.jenis_surat enable row level security;
alter table public.surat_pengajuan enable row level security;
alter table public.pengaduan enable row level security;
alter table public.bansos_program enable row level security;
alter table public.bansos_pendaftaran enable row level security;
alter table public.aset enable row level security;
alter table public.peminjaman_aset enable row level security;
alter table public.audit_log enable row level security;
alter table public.nomor_surat_counter enable row level security;

drop policy if exists "rw_select_authenticated" on public.rw;
create policy "rw_select_authenticated"
on public.rw for select to authenticated
using (auth.uid() is not null);

drop policy if exists "rt_select_authenticated" on public.rt;
create policy "rt_select_authenticated"
on public.rt for select to authenticated
using (auth.uid() is not null);

drop policy if exists "jenis_surat_select_authenticated" on public.jenis_surat;
create policy "jenis_surat_select_authenticated"
on public.jenis_surat for select to authenticated
using (auth.uid() is not null);

drop policy if exists "bansos_program_select_authenticated" on public.bansos_program;
create policy "bansos_program_select_authenticated"
on public.bansos_program for select to authenticated
using (auth.uid() is not null);

drop policy if exists "aset_select_authenticated" on public.aset;
create policy "aset_select_authenticated"
on public.aset for select to authenticated
using (auth.uid() is not null);

drop policy if exists "profiles_select_scoped" on public.profiles;
create policy "profiles_select_scoped"
on public.profiles for select to authenticated
using (
  id = auth.uid()
  or public.auth_role() = 'admin_pusat'
  or (public.auth_role() = 'admin_rt' and role = 'warga' and rt_id = public.auth_rt_id())
  or (public.auth_role() = 'admin_rw' and role = 'warga' and rw_id = public.auth_rw_id())
);

drop policy if exists "profiles_update_self_contact" on public.profiles;
create policy "profiles_update_self_contact"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "surat_pengajuan_select_scoped" on public.surat_pengajuan;
create policy "surat_pengajuan_select_scoped"
on public.surat_pengajuan for select to authenticated
using (public.boleh_akses_warga(warga_id));

drop policy if exists "pengaduan_select_scoped" on public.pengaduan;
create policy "pengaduan_select_scoped"
on public.pengaduan for select to authenticated
using (public.boleh_akses_warga(warga_id));

drop policy if exists "bansos_pendaftaran_select_scoped" on public.bansos_pendaftaran;
create policy "bansos_pendaftaran_select_scoped"
on public.bansos_pendaftaran for select to authenticated
using (public.boleh_akses_warga(warga_id));

drop policy if exists "peminjaman_aset_select_scoped" on public.peminjaman_aset;
create policy "peminjaman_aset_select_scoped"
on public.peminjaman_aset for select to authenticated
using (public.boleh_akses_warga(warga_id));

drop policy if exists "audit_log_select_scoped" on public.audit_log;
create policy "audit_log_select_scoped"
on public.audit_log for select to authenticated
using (public.pengajuan_boleh_dibaca(jenis_layanan, pengajuan_id));

revoke all on table public.rw from anon, authenticated;
revoke all on table public.rt from anon, authenticated;
revoke all on table public.jenis_surat from anon, authenticated;
revoke all on table public.surat_pengajuan from anon, authenticated;
revoke all on table public.pengaduan from anon, authenticated;
revoke all on table public.bansos_program from anon, authenticated;
revoke all on table public.bansos_pendaftaran from anon, authenticated;
revoke all on table public.aset from anon, authenticated;
revoke all on table public.peminjaman_aset from anon, authenticated;
revoke all on table public.audit_log from anon, authenticated;
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.nomor_surat_counter from anon, authenticated;

grant select on table public.rw to authenticated;
grant select on table public.rt to authenticated;
grant select on table public.jenis_surat to authenticated;
grant select on table public.surat_pengajuan to authenticated;
grant select on table public.pengaduan to authenticated;
grant select on table public.bansos_program to authenticated;
grant select on table public.bansos_pendaftaran to authenticated;
grant select on table public.aset to authenticated;
grant select on table public.peminjaman_aset to authenticated;
grant select on table public.audit_log to authenticated;
grant select on table public.profiles to authenticated;

grant update (no_hp) on table public.profiles to authenticated;

revoke all on all sequences in schema public from anon, authenticated;
