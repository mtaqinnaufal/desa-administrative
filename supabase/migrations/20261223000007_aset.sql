create table if not exists public.aset (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  kategori public.aset_kategori not null,
  deskripsi text not null,
  stok_total integer not null check (stok_total >= 0),
  kondisi public.aset_kondisi not null default 'Baik',
  aktif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.peminjaman_aset (
  id uuid primary key default gen_random_uuid(),
  kode_resi text not null unique,
  aset_id uuid not null references public.aset(id),
  warga_id uuid not null references public.profiles(id),
  jumlah integer not null check (jumlah > 0),
  tanggal_mulai date not null,
  tanggal_selesai date not null,
  keperluan text not null,
  status public.aset_status not null default 'menunggu_rt',
  return_stage public.tahap,
  stage_entered_at timestamptz not null default now(),
  submitted_at timestamptz not null default now(),
  tanggal_ambil date,
  tanggal_kembali date,
  catatan_kondisi_kembali text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint peminjaman_aset_kode_resi_format check (
    kode_resi ~ '^LDS-ASET-[0-9]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$'
  ),
  constraint peminjaman_aset_keperluan_check check (char_length(keperluan) between 10 and 500),
  constraint peminjaman_aset_tanggal_check check (tanggal_selesai >= tanggal_mulai),
  constraint peminjaman_aset_return_stage_check check (
    (status = 'revisi' and return_stage is not null)
    or (status <> 'revisi' and return_stage is null)
  ),
  constraint peminjaman_aset_kembali_check check (
    (status = 'dikembalikan' and tanggal_kembali is not null and catatan_kondisi_kembali is not null)
    or (status <> 'dikembalikan' and tanggal_kembali is null and catatan_kondisi_kembali is null)
  ),
  constraint peminjaman_aset_catatan_kembali_check check (
    catatan_kondisi_kembali is null or char_length(catatan_kondisi_kembali) between 5 and 500
  ),
  constraint peminjaman_aset_ambil_check check (
    (status in ('dipinjam', 'dikembalikan') and tanggal_ambil is not null)
    or (status not in ('dipinjam', 'dikembalikan') and tanggal_ambil is null)
  )
);

create index if not exists aset_kategori_idx on public.aset (kategori);
create index if not exists aset_aktif_idx on public.aset (aktif);
create index if not exists peminjaman_aset_aset_id_idx on public.peminjaman_aset (aset_id);
create index if not exists peminjaman_aset_warga_id_idx on public.peminjaman_aset (warga_id);
create index if not exists peminjaman_aset_status_idx on public.peminjaman_aset (status);
create index if not exists peminjaman_aset_stage_entered_at_idx on public.peminjaman_aset (stage_entered_at);
create index if not exists peminjaman_aset_rentang_idx on public.peminjaman_aset (tanggal_mulai, tanggal_selesai);
create index if not exists peminjaman_aset_created_at_idx on public.peminjaman_aset (created_at desc);
