create or replace function public._rpc_admin_stage_validasi(
  p_profile public.profiles,
  p_status text,
  p_warga_id uuid
)
returns public.tahap
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_tahap public.tahap;
  v_warga public.profiles;
  v_expected_role text;
begin
  if p_profile.role not in ('admin_rt', 'admin_rw', 'admin_pusat') then
    raise exception 'AKSES_DITOLAK|Hanya admin yang dapat melakukan aksi ini';
  end if;
  v_tahap := public._rpc_tahap_status(p_status);
  if v_tahap is null then
    raise exception 'TRANSISI_TIDAK_VALID|Pengajuan tidak sedang menunggu verifikasi';
  end if;
  v_expected_role := case v_tahap
    when 'rt' then 'admin_rt'
    when 'rw' then 'admin_rw'
    else 'admin_pusat'
  end;
  if p_profile.role::text <> v_expected_role then
    raise exception 'AKSES_DITOLAK|Anda tidak berwenang memproses tahap ini';
  end if;
  if v_tahap in ('rt', 'rw') then
    select * into v_warga from public.profiles where id = p_warga_id;
    if not found then
      raise exception 'DATA_TIDAK_DITEMUKAN|Profil pemohon tidak ditemukan';
    end if;
    if v_tahap = 'rt' and p_profile.rt_id is distinct from v_warga.rt_id then
      raise exception 'AKSES_DITOLAK|Pengajuan berada di luar wilayah RT Anda';
    end if;
    if v_tahap = 'rw' and p_profile.rw_id is distinct from v_warga.rw_id then
      raise exception 'AKSES_DITOLAK|Pengajuan berada di luar wilayah RW Anda';
    end if;
  end if;
  return v_tahap;
end;
$$;

create or replace function public._rpc_catatan(p_catatan text, p_wajib boolean)
returns text
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_text text := nullif(btrim(coalesce(p_catatan, '')), '');
begin
  if v_text is null then
    if p_wajib then
      raise exception 'CATATAN_WAJIB|Catatan wajib diisi minimal 10 karakter';
    end if;
    return null;
  end if;
  if p_wajib then
    if length(v_text) < 10 or length(v_text) > 500 then
      raise exception 'CATATAN_WAJIB|Catatan wajib 10-500 karakter';
    end if;
  elsif length(v_text) > 500 then
    raise exception 'INPUT_TIDAK_VALID|Catatan maksimal 500 karakter';
  end if;
  return v_text;
end;
$$;

revoke all on function public._rpc_admin_stage_validasi(public.profiles, text, uuid)
  from public, anon, authenticated;
revoke all on function public._rpc_catatan(text, boolean) from public, anon, authenticated;

create or replace function public.aksi_surat(
  p_id uuid,
  p_aksi text,
  p_catatan text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_row public.surat_pengajuan;
  v_tahap public.tahap;
  v_aksi text := lower(btrim(coalesce(p_aksi, '')));
  v_catatan text;
  v_new_status text;
  v_audit_aksi text;
  v_nomor text;
  v_kode text;
  v_tanggal date;
begin
  v_profile := public._rpc_require_profile();
  select * into v_row from public.surat_pengajuan where id = p_id for update;
  if not found then
    raise exception 'DATA_TIDAK_DITEMUKAN|Pengajuan tidak ditemukan';
  end if;
  v_tahap := public._rpc_admin_stage_validasi(v_profile, v_row.status::text, v_row.warga_id);
  if v_aksi not in ('setujui', 'minta_revisi', 'tolak') then
    raise exception 'INPUT_TIDAK_VALID|Aksi tidak dikenal';
  end if;
  v_catatan := public._rpc_catatan(p_catatan, v_aksi <> 'setujui');

  if v_aksi = 'setujui' then
    if v_tahap = 'rt' then
      v_new_status := 'menunggu_rw';
      v_audit_aksi := 'disetujui_rt';
      update public.surat_pengajuan
        set status = 'menunggu_rw', return_stage = null, stage_entered_at = now(), updated_at = now()
        where id = p_id;
    elsif v_tahap = 'rw' then
      v_new_status := 'menunggu_pusat';
      v_audit_aksi := 'disetujui_rw';
      update public.surat_pengajuan
        set status = 'menunggu_pusat', return_stage = null, stage_entered_at = now(), updated_at = now()
        where id = p_id;
    else
      v_nomor := public._rpc_next_nomor_surat(v_row.jenis_surat_kode);
      v_kode := public._rpc_kode_verifikasi();
      v_tanggal := (now() at time zone 'Asia/Jakarta')::date;
      v_new_status := 'disetujui';
      v_audit_aksi := 'surat_terbit';
      update public.surat_pengajuan
        set status = 'disetujui',
            return_stage = null,
            nomor_surat = v_nomor,
            kode_verifikasi = v_kode,
            tanggal_terbit = v_tanggal,
            updated_at = now()
        where id = p_id;
    end if;
  elsif v_aksi = 'minta_revisi' then
    v_new_status := 'revisi';
    v_audit_aksi := 'minta_revisi';
    update public.surat_pengajuan
      set status = 'revisi', return_stage = v_tahap, stage_entered_at = now(), updated_at = now()
      where id = p_id;
  else
    v_new_status := 'ditolak';
    v_audit_aksi := 'ditolak';
    update public.surat_pengajuan
      set status = 'ditolak', return_stage = null, updated_at = now()
      where id = p_id;
  end if;

  perform public._rpc_tulis_audit('surat'::public.jenis_layanan, p_id, v_profile, v_audit_aksi, v_tahap, v_catatan);
  return jsonb_build_object('id', p_id, 'status', v_new_status);
end;
$$;

create or replace function public.aksi_pengaduan(
  p_id uuid,
  p_aksi text,
  p_catatan text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_row public.pengaduan;
  v_tahap public.tahap;
  v_aksi text := lower(btrim(coalesce(p_aksi, '')));
  v_catatan text;
  v_new_status text;
  v_audit_aksi text;
begin
  v_profile := public._rpc_require_profile();
  select * into v_row from public.pengaduan where id = p_id for update;
  if not found then
    raise exception 'DATA_TIDAK_DITEMUKAN|Pengajuan tidak ditemukan';
  end if;
  v_tahap := public._rpc_admin_stage_validasi(v_profile, v_row.status::text, v_row.warga_id);
  if v_aksi not in ('setujui', 'minta_revisi', 'tolak') then
    raise exception 'INPUT_TIDAK_VALID|Aksi tidak dikenal';
  end if;
  v_catatan := public._rpc_catatan(p_catatan, true);

  if v_aksi = 'setujui' then
    if v_tahap = 'rt' then
      v_new_status := 'menunggu_rw';
      v_audit_aksi := 'disetujui_rt';
      update public.pengaduan
        set status = 'menunggu_rw', return_stage = null, stage_entered_at = now(), updated_at = now()
        where id = p_id;
    elsif v_tahap = 'rw' then
      v_new_status := 'menunggu_pusat';
      v_audit_aksi := 'disetujui_rw';
      update public.pengaduan
        set status = 'menunggu_pusat', return_stage = null, stage_entered_at = now(), updated_at = now()
        where id = p_id;
    else
      v_new_status := 'selesai';
      v_audit_aksi := 'disetujui_pusat';
      update public.pengaduan
        set status = 'selesai', return_stage = null, updated_at = now()
        where id = p_id;
    end if;
  elsif v_aksi = 'minta_revisi' then
    v_new_status := 'revisi';
    v_audit_aksi := 'minta_revisi';
    update public.pengaduan
      set status = 'revisi', return_stage = v_tahap, stage_entered_at = now(), updated_at = now()
      where id = p_id;
  else
    v_new_status := 'ditolak';
    v_audit_aksi := 'ditolak';
    update public.pengaduan
      set status = 'ditolak', return_stage = null, updated_at = now()
      where id = p_id;
  end if;

  perform public._rpc_tulis_audit('pengaduan'::public.jenis_layanan, p_id, v_profile, v_audit_aksi, v_tahap, v_catatan);
  return jsonb_build_object('id', p_id, 'status', v_new_status);
end;
$$;

create or replace function public.aksi_bansos(
  p_id uuid,
  p_aksi text,
  p_catatan text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_row public.bansos_pendaftaran;
  v_program public.bansos_program;
  v_tahap public.tahap;
  v_aksi text := lower(btrim(coalesce(p_aksi, '')));
  v_catatan text;
  v_new_status text;
  v_audit_aksi text;
  v_terisi int;
begin
  v_profile := public._rpc_require_profile();
  select * into v_row from public.bansos_pendaftaran where id = p_id for update;
  if not found then
    raise exception 'DATA_TIDAK_DITEMUKAN|Pengajuan tidak ditemukan';
  end if;
  v_tahap := public._rpc_admin_stage_validasi(v_profile, v_row.status::text, v_row.warga_id);
  if v_aksi not in ('setujui', 'minta_revisi', 'tolak') then
    raise exception 'INPUT_TIDAK_VALID|Aksi tidak dikenal';
  end if;
  v_catatan := public._rpc_catatan(p_catatan, v_aksi <> 'setujui');

  if v_aksi = 'setujui' then
    if v_tahap = 'rt' then
      v_new_status := 'menunggu_rw';
      v_audit_aksi := 'disetujui_rt';
      update public.bansos_pendaftaran
        set status = 'menunggu_rw', return_stage = null, stage_entered_at = now(), updated_at = now()
        where id = p_id;
    elsif v_tahap = 'rw' then
      v_new_status := 'menunggu_pusat';
      v_audit_aksi := 'disetujui_rw';
      update public.bansos_pendaftaran
        set status = 'menunggu_pusat', return_stage = null, stage_entered_at = now(), updated_at = now()
        where id = p_id;
    else
      select * into v_program from public.bansos_program where id = v_row.program_id for update;
      if not found then
        raise exception 'DATA_TIDAK_DITEMUKAN|Program bansos tidak ditemukan';
      end if;
      select count(*)::int into v_terisi
      from public.bansos_pendaftaran
      where program_id = v_row.program_id and status in ('disetujui', 'tersalurkan');
      if v_terisi >= v_program.kuota then
        raise exception 'KUOTA_PENUH|Kuota program sudah terpenuhi';
      end if;
      v_new_status := 'disetujui';
      v_audit_aksi := 'disetujui_pusat';
      update public.bansos_pendaftaran
        set status = 'disetujui', return_stage = null, updated_at = now()
        where id = p_id;
    end if;
  elsif v_aksi = 'minta_revisi' then
    v_new_status := 'revisi';
    v_audit_aksi := 'minta_revisi';
    update public.bansos_pendaftaran
      set status = 'revisi', return_stage = v_tahap, stage_entered_at = now(), updated_at = now()
      where id = p_id;
  else
    v_new_status := 'ditolak';
    v_audit_aksi := 'ditolak';
    update public.bansos_pendaftaran
      set status = 'ditolak', return_stage = null, updated_at = now()
      where id = p_id;
  end if;

  perform public._rpc_tulis_audit('bansos'::public.jenis_layanan, p_id, v_profile, v_audit_aksi, v_tahap, v_catatan);
  return jsonb_build_object('id', p_id, 'status', v_new_status);
end;
$$;

create or replace function public.aksi_peminjaman(
  p_id uuid,
  p_aksi text,
  p_catatan text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_row public.peminjaman_aset;
  v_aset public.aset;
  v_tahap public.tahap;
  v_aksi text := lower(btrim(coalesce(p_aksi, '')));
  v_catatan text;
  v_new_status text;
  v_audit_aksi text;
  v_terpakai int;
  v_tersedia int;
begin
  v_profile := public._rpc_require_profile();
  select * into v_row from public.peminjaman_aset where id = p_id for update;
  if not found then
    raise exception 'DATA_TIDAK_DITEMUKAN|Pengajuan tidak ditemukan';
  end if;
  v_tahap := public._rpc_admin_stage_validasi(v_profile, v_row.status::text, v_row.warga_id);
  if v_aksi not in ('setujui', 'minta_revisi', 'tolak') then
    raise exception 'INPUT_TIDAK_VALID|Aksi tidak dikenal';
  end if;
  v_catatan := public._rpc_catatan(p_catatan, v_aksi <> 'setujui');

  if v_aksi = 'setujui' then
    if v_tahap = 'rt' then
      v_new_status := 'menunggu_rw';
      v_audit_aksi := 'disetujui_rt';
      update public.peminjaman_aset
        set status = 'menunggu_rw', return_stage = null, stage_entered_at = now(), updated_at = now()
        where id = p_id;
    elsif v_tahap = 'rw' then
      v_new_status := 'menunggu_pusat';
      v_audit_aksi := 'disetujui_rw';
      update public.peminjaman_aset
        set status = 'menunggu_pusat', return_stage = null, stage_entered_at = now(), updated_at = now()
        where id = p_id;
    else
      select * into v_aset from public.aset where id = v_row.aset_id for update;
      if not found then
        raise exception 'DATA_TIDAK_DITEMUKAN|Aset tidak ditemukan';
      end if;
      if not v_aset.aktif then
        raise exception 'INPUT_TIDAK_VALID|Aset sudah tidak aktif';
      end if;
      select coalesce(sum(jumlah), 0)::int into v_terpakai
      from public.peminjaman_aset
      where aset_id = v_row.aset_id
        and id <> v_row.id
        and status in ('disetujui', 'dipinjam')
        and tanggal_mulai <= v_row.tanggal_selesai
        and tanggal_selesai >= v_row.tanggal_mulai;
      v_tersedia := greatest(v_aset.stok_total - v_terpakai, 0);
      if v_row.jumlah > v_tersedia then
        raise exception 'STOK_TIDAK_CUKUP|Stok tersedia hanya % untuk rentang tanggal tersebut', v_tersedia;
      end if;
      v_new_status := 'disetujui';
      v_audit_aksi := 'disetujui_pusat';
      update public.peminjaman_aset
        set status = 'disetujui', return_stage = null, updated_at = now()
        where id = p_id;
    end if;
  elsif v_aksi = 'minta_revisi' then
    v_new_status := 'revisi';
    v_audit_aksi := 'minta_revisi';
    update public.peminjaman_aset
      set status = 'revisi', return_stage = v_tahap, stage_entered_at = now(), updated_at = now()
      where id = p_id;
  else
    v_new_status := 'ditolak';
    v_audit_aksi := 'ditolak';
    update public.peminjaman_aset
      set status = 'ditolak', return_stage = null, updated_at = now()
      where id = p_id;
  end if;

  perform public._rpc_tulis_audit('aset'::public.jenis_layanan, p_id, v_profile, v_audit_aksi, v_tahap, v_catatan);
  return jsonb_build_object('id', p_id, 'status', v_new_status);
end;
$$;

revoke all on function public.aksi_surat(uuid, text, text) from public, anon, authenticated;
revoke all on function public.aksi_pengaduan(uuid, text, text) from public, anon, authenticated;
revoke all on function public.aksi_bansos(uuid, text, text) from public, anon, authenticated;
revoke all on function public.aksi_peminjaman(uuid, text, text) from public, anon, authenticated;

grant execute on function public.aksi_surat(uuid, text, text) to authenticated;
grant execute on function public.aksi_pengaduan(uuid, text, text) to authenticated;
grant execute on function public.aksi_bansos(uuid, text, text) to authenticated;
grant execute on function public.aksi_peminjaman(uuid, text, text) to authenticated;
