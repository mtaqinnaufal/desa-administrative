create or replace function public._rpc_tulis_audit(
  p_jenis public.jenis_layanan,
  p_pengajuan_id uuid,
  p_profile public.profiles,
  p_aksi text,
  p_tahap public.tahap default null,
  p_catatan text default null
)
returns void
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.audit_log (
    jenis_layanan, pengajuan_id, actor_id, actor_peran, actor_nama, aksi, tahap, catatan
  ) values (
    p_jenis, p_pengajuan_id, p_profile.id, p_profile.role::text, p_profile.nama_lengkap, p_aksi, p_tahap, p_catatan
  );
end;
$$;

revoke all on function public._rpc_tulis_audit(public.jenis_layanan, uuid, public.profiles, text, public.tahap, text)
  from public, anon, authenticated;

create or replace function public.ajukan_surat(p_jenis_kode text, p_data jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_jenis text;
  v_id uuid;
  v_kode text;
begin
  v_profile := public._rpc_require_profile();
  if v_profile.role <> 'warga' then
    raise exception 'AKSES_DITOLAK|Hanya warga yang dapat mengajukan surat';
  end if;
  if v_profile.rt_id is null or v_profile.rw_id is null then
    raise exception 'AKSES_DITOLAK|Data wilayah profil belum lengkap';
  end if;
  v_jenis := upper(btrim(coalesce(p_jenis_kode, '')));
  if not exists (select 1 from public.jenis_surat where kode = v_jenis) then
    raise exception 'INPUT_TIDAK_VALID|Jenis surat tidak dikenal';
  end if;
  perform public._rpc_validasi_surat(v_jenis, p_data);
  v_kode := public._rpc_kode_resi('SRT');
  insert into public.surat_pengajuan (
    kode_resi, warga_id, jenis_surat_kode, status, data, stage_entered_at, submitted_at
  ) values (
    v_kode, v_profile.id, v_jenis, 'menunggu_rt', p_data, now(), now()
  )
  returning id into v_id;
  perform public._rpc_tulis_audit('surat'::public.jenis_layanan, v_id, v_profile, 'diajukan');
  return jsonb_build_object('id', v_id, 'kode_resi', v_kode, 'status', 'menunggu_rt');
end;
$$;

create or replace function public.ajukan_pengaduan(p_data jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_parsed record;
  v_id uuid;
  v_kode text;
begin
  v_profile := public._rpc_require_profile();
  if v_profile.role <> 'warga' then
    raise exception 'AKSES_DITOLAK|Hanya warga yang dapat mengajukan pengaduan';
  end if;
  if v_profile.rt_id is null or v_profile.rw_id is null then
    raise exception 'AKSES_DITOLAK|Data wilayah profil belum lengkap';
  end if;
  select * into v_parsed from public._rpc_parse_pengaduan(p_data, false, null);
  v_kode := public._rpc_kode_resi('ADU');
  insert into public.pengaduan (
    kode_resi, warga_id, kategori, judul, deskripsi, patokan_lokasi, foto_path,
    status, stage_entered_at, submitted_at
  ) values (
    v_kode, v_profile.id, v_parsed.kategori, v_parsed.judul, v_parsed.deskripsi,
    v_parsed.patokan_lokasi, v_parsed.foto_path, 'menunggu_rt', now(), now()
  )
  returning id into v_id;
  perform public._rpc_tulis_audit('pengaduan'::public.jenis_layanan, v_id, v_profile, 'diajukan');
  return jsonb_build_object('id', v_id, 'kode_resi', v_kode, 'status', 'menunggu_rt');
end;
$$;

create or replace function public.daftar_bansos(p_program_id uuid, p_data jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_program public.bansos_program;
  v_parsed record;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_id uuid;
  v_kode text;
begin
  v_profile := public._rpc_require_profile();
  if v_profile.role <> 'warga' then
    raise exception 'AKSES_DITOLAK|Hanya warga yang dapat mendaftar program bansos';
  end if;
  select * into v_program from public.bansos_program where id = p_program_id for update;
  if not found then
    raise exception 'DATA_TIDAK_DITEMUKAN|Program bansos tidak ditemukan';
  end if;
  if not v_program.dibuka then
    raise exception 'PENDAFTARAN_DITUTUP|Pendaftaran program sedang ditutup';
  end if;
  if v_today < v_program.periode_mulai or v_today > v_program.periode_selesai then
    raise exception 'PENDAFTARAN_DITUTUP|Program berada di luar periode pendaftaran';
  end if;
  if exists (
    select 1 from public.bansos_pendaftaran
    where program_id = p_program_id and warga_id = v_profile.id
  ) then
    raise exception 'SUDAH_MENDAFTAR|Anda sudah terdaftar pada program ini';
  end if;
  select * into v_parsed from public._rpc_parse_bansos(p_data);
  v_kode := public._rpc_kode_resi('BNS');
  begin
    insert into public.bansos_pendaftaran (
      kode_resi, program_id, warga_id, alasan, penghasilan, tanggungan, kondisi_khusus,
      status, stage_entered_at, submitted_at
    ) values (
      v_kode, p_program_id, v_profile.id, v_parsed.alasan, v_parsed.penghasilan,
      v_parsed.tanggungan, v_parsed.kondisi_khusus, 'menunggu_rt', now(), now()
    )
    returning id into v_id;
  exception when unique_violation then
    raise exception 'SUDAH_MENDAFTAR|Anda sudah terdaftar pada program ini';
  end;
  perform public._rpc_tulis_audit('bansos'::public.jenis_layanan, v_id, v_profile, 'diajukan');
  return jsonb_build_object('id', v_id, 'kode_resi', v_kode, 'status', 'menunggu_rt');
end;
$$;

create or replace function public.ajukan_peminjaman(p_aset_id uuid, p_data jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_aset public.aset;
  v_parsed record;
  v_terpakai int;
  v_tersedia int;
  v_id uuid;
  v_kode text;
begin
  v_profile := public._rpc_require_profile();
  if v_profile.role <> 'warga' then
    raise exception 'AKSES_DITOLAK|Hanya warga yang dapat mengajukan peminjaman aset';
  end if;
  select * into v_aset from public.aset where id = p_aset_id for update;
  if not found then
    raise exception 'DATA_TIDAK_DITEMUKAN|Aset tidak ditemukan';
  end if;
  if not v_aset.aktif then
    raise exception 'INPUT_TIDAK_VALID|Aset sedang tidak aktif';
  end if;
  if v_aset.stok_total <= 0 then
    raise exception 'INPUT_TIDAK_VALID|Stok aset sedang tidak tersedia';
  end if;
  select * into v_parsed from public._rpc_parse_peminjaman(p_data, v_aset.stok_total);
  select coalesce(sum(jumlah), 0)::int into v_terpakai
  from public.peminjaman_aset
  where aset_id = p_aset_id
    and status in ('disetujui', 'dipinjam')
    and tanggal_mulai <= v_parsed.tanggal_selesai
    and tanggal_selesai >= v_parsed.tanggal_mulai;
  v_tersedia := greatest(v_aset.stok_total - v_terpakai, 0);
  if v_parsed.jumlah > v_tersedia then
    raise exception 'STOK_TIDAK_CUKUP|Stok tersedia hanya % untuk rentang tanggal tersebut', v_tersedia;
  end if;
  v_kode := public._rpc_kode_resi('ASET');
  insert into public.peminjaman_aset (
    kode_resi, aset_id, warga_id, jumlah, tanggal_mulai, tanggal_selesai, keperluan,
    status, stage_entered_at, submitted_at
  ) values (
    v_kode, p_aset_id, v_profile.id, v_parsed.jumlah, v_parsed.tanggal_mulai,
    v_parsed.tanggal_selesai, v_parsed.keperluan, 'menunggu_rt', now(), now()
  )
  returning id into v_id;
  perform public._rpc_tulis_audit('aset'::public.jenis_layanan, v_id, v_profile, 'diajukan');
  return jsonb_build_object('id', v_id, 'kode_resi', v_kode, 'status', 'menunggu_rt');
end;
$$;

create or replace function public.kirim_revisi(p_jenis text, p_id uuid, p_data jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_jenis text := lower(btrim(coalesce(p_jenis, '')));
  v_jenis_enum public.jenis_layanan;
  v_surat public.surat_pengajuan;
  v_pengaduan public.pengaduan;
  v_bansos public.bansos_pendaftaran;
  v_peminjaman public.peminjaman_aset;
  v_aset public.aset;
  v_parsed record;
  v_new_status text;
  v_terpakai int;
  v_tersedia int;
begin
  v_profile := public._rpc_require_profile();
  if v_profile.role <> 'warga' then
    raise exception 'AKSES_DITOLAK|Hanya warga yang dapat mengirim revisi';
  end if;
  if v_jenis not in ('surat', 'pengaduan', 'bansos', 'aset') then
    raise exception 'INPUT_TIDAK_VALID|Jenis pengajuan tidak valid';
  end if;

  if v_jenis = 'surat' then
    select * into v_surat from public.surat_pengajuan where id = p_id for update;
    if not found then
      raise exception 'DATA_TIDAK_DITEMUKAN|Pengajuan tidak ditemukan';
    end if;
    if v_surat.warga_id <> v_profile.id then
      raise exception 'AKSES_DITOLAK|Anda tidak berhak mengubah pengajuan ini';
    end if;
    if v_surat.status <> 'revisi' or v_surat.return_stage is null then
      raise exception 'TRANSISI_TIDAK_VALID|Pengajuan tidak sedang menunggu revisi';
    end if;
    perform public._rpc_validasi_surat(v_surat.jenis_surat_kode, p_data);
    v_new_status := 'menunggu_' || v_surat.return_stage::text;
    update public.surat_pengajuan
      set data = p_data,
          status = v_new_status::public.surat_status,
          return_stage = null,
          stage_entered_at = now(),
          updated_at = now()
      where id = p_id;
    v_jenis_enum := 'surat';
  elsif v_jenis = 'pengaduan' then
    select * into v_pengaduan from public.pengaduan where id = p_id for update;
    if not found then
      raise exception 'DATA_TIDAK_DITEMUKAN|Pengajuan tidak ditemukan';
    end if;
    if v_pengaduan.warga_id <> v_profile.id then
      raise exception 'AKSES_DITOLAK|Anda tidak berhak mengubah pengajuan ini';
    end if;
    if v_pengaduan.status <> 'revisi' or v_pengaduan.return_stage is null then
      raise exception 'TRANSISI_TIDAK_VALID|Pengajuan tidak sedang menunggu revisi';
    end if;
    select * into v_parsed from public._rpc_parse_pengaduan(p_data, true, v_pengaduan.foto_path);
    v_new_status := 'menunggu_' || v_pengaduan.return_stage::text;
    update public.pengaduan
      set kategori = v_parsed.kategori,
          judul = v_parsed.judul,
          deskripsi = v_parsed.deskripsi,
          patokan_lokasi = v_parsed.patokan_lokasi,
          foto_path = v_parsed.foto_path,
          status = v_new_status::public.pengaduan_status,
          return_stage = null,
          stage_entered_at = now(),
          updated_at = now()
      where id = p_id;
    v_jenis_enum := 'pengaduan';
  elsif v_jenis = 'bansos' then
    select * into v_bansos from public.bansos_pendaftaran where id = p_id for update;
    if not found then
      raise exception 'DATA_TIDAK_DITEMUKAN|Pengajuan tidak ditemukan';
    end if;
    if v_bansos.warga_id <> v_profile.id then
      raise exception 'AKSES_DITOLAK|Anda tidak berhak mengubah pengajuan ini';
    end if;
    if v_bansos.status <> 'revisi' or v_bansos.return_stage is null then
      raise exception 'TRANSISI_TIDAK_VALID|Pengajuan tidak sedang menunggu revisi';
    end if;
    select * into v_parsed from public._rpc_parse_bansos(p_data);
    v_new_status := 'menunggu_' || v_bansos.return_stage::text;
    update public.bansos_pendaftaran
      set alasan = v_parsed.alasan,
          penghasilan = v_parsed.penghasilan,
          tanggungan = v_parsed.tanggungan,
          kondisi_khusus = v_parsed.kondisi_khusus,
          status = v_new_status::public.bansos_status,
          return_stage = null,
          stage_entered_at = now(),
          updated_at = now()
      where id = p_id;
    v_jenis_enum := 'bansos';
  else
    select * into v_peminjaman from public.peminjaman_aset where id = p_id for update;
    if not found then
      raise exception 'DATA_TIDAK_DITEMUKAN|Pengajuan tidak ditemukan';
    end if;
    if v_peminjaman.warga_id <> v_profile.id then
      raise exception 'AKSES_DITOLAK|Anda tidak berhak mengubah pengajuan ini';
    end if;
    if v_peminjaman.status <> 'revisi' or v_peminjaman.return_stage is null then
      raise exception 'TRANSISI_TIDAK_VALID|Pengajuan tidak sedang menunggu revisi';
    end if;
    select * into v_aset from public.aset where id = v_peminjaman.aset_id for update;
    if not v_aset.aktif then
      raise exception 'INPUT_TIDAK_VALID|Aset sedang tidak aktif';
    end if;
    if v_aset.stok_total <= 0 then
      raise exception 'INPUT_TIDAK_VALID|Stok aset sedang tidak tersedia';
    end if;
    select * into v_parsed from public._rpc_parse_peminjaman(p_data, v_aset.stok_total);
    select coalesce(sum(jumlah), 0)::int into v_terpakai
    from public.peminjaman_aset
    where aset_id = v_peminjaman.aset_id
      and id <> p_id
      and status in ('disetujui', 'dipinjam')
      and tanggal_mulai <= v_parsed.tanggal_selesai
      and tanggal_selesai >= v_parsed.tanggal_mulai;
    v_tersedia := greatest(v_aset.stok_total - v_terpakai, 0);
    if v_parsed.jumlah > v_tersedia then
      raise exception 'STOK_TIDAK_CUKUP|Stok tersedia hanya % untuk rentang tanggal tersebut', v_tersedia;
    end if;
    v_new_status := 'menunggu_' || v_peminjaman.return_stage::text;
    update public.peminjaman_aset
      set jumlah = v_parsed.jumlah,
          tanggal_mulai = v_parsed.tanggal_mulai,
          tanggal_selesai = v_parsed.tanggal_selesai,
          keperluan = v_parsed.keperluan,
          status = v_new_status::public.aset_status,
          return_stage = null,
          stage_entered_at = now(),
          updated_at = now()
      where id = p_id;
    v_jenis_enum := 'aset';
  end if;

  perform public._rpc_tulis_audit(v_jenis_enum, p_id, v_profile, 'revisi_dikirim');
  return jsonb_build_object('id', p_id, 'status', v_new_status);
end;
$$;

create or replace function public.batalkan_pengajuan(p_jenis text, p_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_jenis text := lower(btrim(coalesce(p_jenis, '')));
  v_jenis_enum public.jenis_layanan;
  v_status text;
  v_warga_id uuid;
begin
  v_profile := public._rpc_require_profile();
  if v_profile.role <> 'warga' then
    raise exception 'AKSES_DITOLAK|Hanya warga yang dapat membatalkan pengajuan';
  end if;
  if v_jenis not in ('surat', 'pengaduan', 'bansos', 'aset') then
    raise exception 'INPUT_TIDAK_VALID|Jenis pengajuan tidak valid';
  end if;

  if v_jenis = 'surat' then
    select warga_id, status::text into v_warga_id, v_status
    from public.surat_pengajuan where id = p_id for update;
  elsif v_jenis = 'pengaduan' then
    select warga_id, status::text into v_warga_id, v_status
    from public.pengaduan where id = p_id for update;
  elsif v_jenis = 'bansos' then
    select warga_id, status::text into v_warga_id, v_status
    from public.bansos_pendaftaran where id = p_id for update;
  else
    select warga_id, status::text into v_warga_id, v_status
    from public.peminjaman_aset where id = p_id for update;
  end if;

  if not found or v_warga_id is null then
    raise exception 'DATA_TIDAK_DITEMUKAN|Pengajuan tidak ditemukan';
  end if;
  if v_warga_id <> v_profile.id then
    raise exception 'AKSES_DITOLAK|Anda tidak berhak membatalkan pengajuan ini';
  end if;
  if v_status not in ('menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'revisi') then
    raise exception 'TRANSISI_TIDAK_VALID|Pengajuan sudah final dan tidak dapat dibatalkan';
  end if;

  if v_jenis = 'surat' then
    update public.surat_pengajuan
      set status = 'dibatalkan', return_stage = null, updated_at = now()
      where id = p_id;
    v_jenis_enum := 'surat';
  elsif v_jenis = 'pengaduan' then
    update public.pengaduan
      set status = 'dibatalkan', return_stage = null, updated_at = now()
      where id = p_id;
    v_jenis_enum := 'pengaduan';
  elsif v_jenis = 'bansos' then
    update public.bansos_pendaftaran
      set status = 'dibatalkan', return_stage = null, updated_at = now()
      where id = p_id;
    v_jenis_enum := 'bansos';
  else
    update public.peminjaman_aset
      set status = 'dibatalkan', return_stage = null, updated_at = now()
      where id = p_id;
    v_jenis_enum := 'aset';
  end if;

  perform public._rpc_tulis_audit(v_jenis_enum, p_id, v_profile, 'dibatalkan');
  return jsonb_build_object('id', p_id, 'status', 'dibatalkan');
end;
$$;

revoke all on function public.ajukan_surat(text, jsonb) from public, anon, authenticated;
revoke all on function public.ajukan_pengaduan(jsonb) from public, anon, authenticated;
revoke all on function public.daftar_bansos(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.ajukan_peminjaman(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.kirim_revisi(text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.batalkan_pengajuan(text, uuid) from public, anon, authenticated;

grant execute on function public.ajukan_surat(text, jsonb) to authenticated;
grant execute on function public.ajukan_pengaduan(jsonb) to authenticated;
grant execute on function public.daftar_bansos(uuid, jsonb) to authenticated;
grant execute on function public.ajukan_peminjaman(uuid, jsonb) to authenticated;
grant execute on function public.kirim_revisi(text, uuid, jsonb) to authenticated;
grant execute on function public.batalkan_pengajuan(text, uuid) to authenticated;
