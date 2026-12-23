create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

do $$
begin
  begin
    create type public.user_role as enum ('warga', 'admin_rt', 'admin_rw', 'admin_pusat');
  exception when duplicate_object then null;
  end;

  begin
    create type public.tahap as enum ('rt', 'rw', 'pusat');
  exception when duplicate_object then null;
  end;

  begin
    create type public.jenis_layanan as enum ('surat', 'pengaduan', 'bansos', 'aset');
  exception when duplicate_object then null;
  end;

  begin
    create type public.surat_status as enum (
      'menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'revisi', 'disetujui', 'ditolak', 'dibatalkan'
    );
  exception when duplicate_object then null;
  end;

  begin
    create type public.pengaduan_status as enum (
      'menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'revisi', 'selesai', 'ditolak', 'dibatalkan'
    );
  exception when duplicate_object then null;
  end;

  begin
    create type public.bansos_status as enum (
      'menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'revisi', 'disetujui', 'tersalurkan', 'ditolak', 'dibatalkan'
    );
  exception when duplicate_object then null;
  end;

  begin
    create type public.aset_status as enum (
      'menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'revisi', 'disetujui', 'dipinjam', 'dikembalikan', 'ditolak', 'dibatalkan'
    );
  exception when duplicate_object then null;
  end;

  begin
    create type public.pengaduan_kategori as enum (
      'Infrastruktur',
      'Kebersihan & Lingkungan',
      'Pelayanan Publik',
      'Keamanan & Ketertiban',
      'Sosial & Kesejahteraan',
      'Lainnya'
    );
  exception when duplicate_object then null;
  end;

  begin
    create type public.bansos_kategori as enum (
      'Sembako', 'Pendidikan', 'Kesehatan', 'Bencana/Darurat', 'Lainnya'
    );
  exception when duplicate_object then null;
  end;

  begin
    create type public.aset_kategori as enum (
      'Tenda & Perlengkapan Acara',
      'Furnitur',
      'Elektronik & Sound System',
      'Alat Masak',
      'Alat Olahraga',
      'Lainnya'
    );
  exception when duplicate_object then null;
  end;

  begin
    create type public.aset_kondisi as enum ('Baik', 'Rusak ringan', 'Rusak berat');
  exception when duplicate_object then null;
  end;
end $$;
