create table if not exists public.bansos_program (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  kategori public.bansos_kategori not null,
  deskripsi text not null,
  syarat text[] not null default '{}',
  kuota integer not null check (kuota > 0),
  periode_mulai date not null,
  periode_selesai date not null,
  dibuka boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bansos_program_periode_check check (periode_selesai >= periode_mulai)
);

create table if not exists public.bansos_pendaftaran (
  id uuid primary key default gen_random_uuid(),
  kode_resi text not null unique,
  program_id uuid not null references public.bansos_program(id),
  warga_id uuid not null references public.profiles(id),
  alasan text not null,
  penghasilan numeric not null,
  tanggungan integer not null,
  kondisi_khusus text,
  status public.bansos_status not null default 'menunggu_rt',
  return_stage public.tahap,
  stage_entered_at timestamptz not null default now(),
  submitted_at timestamptz not null default now(),
  tanggal_penyaluran date,
  catatan_penyaluran text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bansos_pendaftaran_program_warga_unique unique (program_id, warga_id),
  constraint bansos_pendaftaran_kode_resi_format check (
    kode_resi ~ '^LDS-BNS-[0-9]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$'
  ),
  constraint bansos_pendaftaran_alasan_check check (char_length(alasan) between 20 and 1000),
  constraint bansos_pendaftaran_penghasilan_check check (penghasilan >= 0),
  constraint bansos_pendaftaran_tanggungan_check check (tanggungan >= 0),
  constraint bansos_pendaftaran_return_stage_check check (
    (status = 'revisi' and return_stage is not null)
    or (status <> 'revisi' and return_stage is null)
  ),
  constraint bansos_pendaftaran_penyaluran_check check (
    (status = 'tersalurkan' and tanggal_penyaluran is not null)
    or (status <> 'tersalurkan' and tanggal_penyaluran is null)
  ),
  constraint bansos_pendaftaran_catatan_penyaluran_check check (
    catatan_penyaluran is null or status = 'tersalurkan'
  )
);

create index if not exists bansos_program_dibuka_idx on public.bansos_program (dibuka);
create index if not exists bansos_pendaftaran_program_id_idx on public.bansos_pendaftaran (program_id);
create index if not exists bansos_pendaftaran_warga_id_idx on public.bansos_pendaftaran (warga_id);
create index if not exists bansos_pendaftaran_status_idx on public.bansos_pendaftaran (status);
create index if not exists bansos_pendaftaran_stage_entered_at_idx on public.bansos_pendaftaran (stage_entered_at);
create index if not exists bansos_pendaftaran_created_at_idx on public.bansos_pendaftaran (created_at desc);
