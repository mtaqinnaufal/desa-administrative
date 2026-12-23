create table if not exists public.surat_pengajuan (
  id uuid primary key default gen_random_uuid(),
  kode_resi text not null unique,
  warga_id uuid not null references public.profiles(id),
  jenis_surat_kode text not null references public.jenis_surat(kode),
  status public.surat_status not null default 'menunggu_rt',
  return_stage public.tahap,
  data jsonb not null default '{}'::jsonb,
  stage_entered_at timestamptz not null default now(),
  submitted_at timestamptz not null default now(),
  nomor_surat text unique,
  kode_verifikasi text unique,
  tanggal_terbit date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint surat_pengajuan_kode_resi_format check (
    kode_resi ~ '^LDS-SRT-[0-9]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$'
  ),
  constraint surat_pengajuan_nomor_format check (
    nomor_surat is null or nomor_surat ~ '^DS-SM/(SKD|SKTM|SKU|SPN|SKL|SKCK)/[0-9]{4}/[0-9]{4}$'
  ),
  constraint surat_pengajuan_kode_verifikasi_format check (
    kode_verifikasi is null or kode_verifikasi ~ '^VRF-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$'
  ),
  constraint surat_pengajuan_return_stage_check check (
    (status = 'revisi' and return_stage is not null)
    or (status <> 'revisi' and return_stage is null)
  ),
  constraint surat_pengajuan_terbit_check check (
    (status = 'disetujui' and nomor_surat is not null and kode_verifikasi is not null and tanggal_terbit is not null)
    or (status <> 'disetujui' and nomor_surat is null and kode_verifikasi is null and tanggal_terbit is null)
  )
);

create index if not exists surat_pengajuan_status_idx on public.surat_pengajuan (status);
create index if not exists surat_pengajuan_stage_entered_at_idx on public.surat_pengajuan (stage_entered_at);
create index if not exists surat_pengajuan_warga_id_idx on public.surat_pengajuan (warga_id);
create index if not exists surat_pengajuan_jenis_surat_kode_idx on public.surat_pengajuan (jenis_surat_kode);
create index if not exists surat_pengajuan_created_at_idx on public.surat_pengajuan (created_at desc);

create table if not exists public.pengaduan (
  id uuid primary key default gen_random_uuid(),
  kode_resi text not null unique,
  warga_id uuid not null references public.profiles(id),
  kategori public.pengaduan_kategori not null,
  judul text not null,
  deskripsi text not null,
  patokan_lokasi text,
  foto_path text,
  status public.pengaduan_status not null default 'menunggu_rt',
  return_stage public.tahap,
  stage_entered_at timestamptz not null default now(),
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pengaduan_kode_resi_format check (
    kode_resi ~ '^LDS-ADU-[0-9]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$'
  ),
  constraint pengaduan_judul_check check (char_length(judul) between 5 and 100),
  constraint pengaduan_deskripsi_check check (char_length(deskripsi) between 20 and 2000),
  constraint pengaduan_patokan_lokasi_check check (patokan_lokasi is null or char_length(patokan_lokasi) <= 200),
  constraint pengaduan_foto_path_check check (
    foto_path is null or split_part(foto_path, '/', 1) = warga_id::text
  ),
  constraint pengaduan_return_stage_check check (
    (status = 'revisi' and return_stage is not null)
    or (status <> 'revisi' and return_stage is null)
  )
);

create index if not exists pengaduan_status_idx on public.pengaduan (status);
create index if not exists pengaduan_stage_entered_at_idx on public.pengaduan (stage_entered_at);
create index if not exists pengaduan_warga_id_idx on public.pengaduan (warga_id);
create index if not exists pengaduan_kategori_idx on public.pengaduan (kategori);
create index if not exists pengaduan_created_at_idx on public.pengaduan (created_at desc);
