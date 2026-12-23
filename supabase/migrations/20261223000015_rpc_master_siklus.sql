create or replace function public._rpc_require_admin_pusat()
returns public.profiles
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
begin
  v_profile := public._rpc_require_profile();
  if v_profile.role <> 'admin_pusat' then
    raise exception 'AKSES_DITOLAK|Hanya Admin Pusat yang dapat melakukan aksi ini';
  end if;
  return v_profile;
end;
$$;

revoke all on function public._rpc_require_admin_pusat() from public, anon, authenticated;

create or replace function public.kelola_program_bansos(
  p_mode text,
  p_id uuid default null,
  p_data jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_mode text := lower(btrim(coalesce(p_mode, '')));
  v_program public.bansos_program;
  v_parsed record;
  v_id uuid;
begin
  v_profile := public._rpc_require_admin_pusat();

  if v_mode = 'buat' then
    if p_id is not null then
      raise exception 'INPUT_TIDAK_VALID|ID program harus kosong saat membuat program baru';
    end if;
    select * into v_parsed from public._rpc_parse_program_bansos(p_data);
    insert into public.bansos_program (
      nama, kategori, deskripsi, syarat, kuota, periode_mulai, periode_selesai, dibuka, created_by
    ) values (
      v_parsed.nama, v_parsed.kategori, v_parsed.deskripsi, v_parsed.syarat, v_parsed.kuota,
      v_parsed.periode_mulai, v_parsed.periode_selesai, false, v_profile.id
    )
    returning id into v_id;
    return jsonb_build_object('id', v_id);
  end if;

  if v_mode in ('ubah', 'buka', 'tutup') then
    if p_id is null then
      raise exception 'INPUT_TIDAK_VALID|ID program wajib diisi';
    end if;
    select * into v_program from public.bansos_program where id = p_id for update;
    if not found then
      raise exception 'DATA_TIDAK_DITEMUKAN|Program bansos tidak ditemukan';
    end if;

    if v_mode = 'ubah' then
      if exists (select 1 from public.bansos_pendaftaran where program_id = p_id) then
        raise exception 'PROGRAM_TERKUNCI|Program sudah memiliki pendaftaran sehingga tidak dapat diubah';
      end if;
      select * into v_parsed from public._rpc_parse_program_bansos(p_data);
      update public.bansos_program
        set nama = v_parsed.nama,
            kategori = v_parsed.kategori,
            deskripsi = v_parsed.deskripsi,
            syarat = v_parsed.syarat,
            kuota = v_parsed.kuota,
            periode_mulai = v_parsed.periode_mulai,
            periode_selesai = v_parsed.periode_selesai,
            updated_at = now()
        where id = p_id;
    elsif v_mode = 'buka' then
      update public.bansos_program set dibuka = true, updated_at = now() where id = p_id;
    else
      update public.bansos_program set dibuka = false, updated_at = now() where id = p_id;
    end if;
    return jsonb_build_object('id', p_id);
  end if;

  raise exception 'INPUT_TIDAK_VALID|Mode tidak dikenal';
end;
$$;

create or replace function public.catat_penyaluran_bansos(
  p_id uuid,
  p_tanggal date,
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
  v_catatan text;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  v_profile := public._rpc_require_admin_pusat();
  if p_tanggal is null then
    raise exception 'TANGGAL_TIDAK_VALID|Tanggal penyaluran wajib diisi';
  end if;
  if p_tanggal > v_today then
    raise exception 'TANGGAL_TIDAK_VALID|Tanggal penyaluran tidak boleh di masa depan';
  end if;
  select * into v_row from public.bansos_pendaftaran where id = p_id for update;
  if not found then
    raise exception 'DATA_TIDAK_DITEMUKAN|Pendaftaran bansos tidak ditemukan';
  end if;
  if v_row.status <> 'disetujui' then
    raise exception 'TRANSISI_TIDAK_VALID|Hanya pendaftaran berstatus disetujui yang dapat dicatat penyalurannya';
  end if;
  v_catatan := nullif(btrim(coalesce(p_catatan, '')), '');
  if v_catatan is not null and length(v_catatan) > 500 then
    raise exception 'INPUT_TIDAK_VALID|Catatan maksimal 500 karakter';
  end if;
  update public.bansos_pendaftaran
    set tanggal_penyaluran = p_tanggal,
        catatan_penyaluran = v_catatan,
        status = 'tersalurkan',
        return_stage = null,
        updated_at = now()
    where id = p_id;
  perform public._rpc_tulis_audit('bansos'::public.jenis_layanan, p_id, v_profile, 'penyaluran_dicatat', 'pusat', v_catatan);
  return jsonb_build_object('id', p_id, 'status', 'tersalurkan');
end;
$$;

create or replace function public.kelola_aset(
  p_mode text,
  p_id uuid default null,
  p_data jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_mode text := lower(btrim(coalesce(p_mode, '')));
  v_aset public.aset;
  v_parsed record;
  v_id uuid;
begin
  v_profile := public._rpc_require_admin_pusat();

  if v_mode = 'buat' then
    if p_id is not null then
      raise exception 'INPUT_TIDAK_VALID|ID aset harus kosong saat membuat aset baru';
    end if;
    select * into v_parsed from public._rpc_parse_aset(p_data);
    insert into public.aset (nama, kategori, deskripsi, stok_total, kondisi, aktif)
    values (v_parsed.nama, v_parsed.kategori, v_parsed.deskripsi, v_parsed.stok_total, v_parsed.kondisi, true)
    returning id into v_id;
    return jsonb_build_object('id', v_id);
  end if;

  if v_mode in ('ubah', 'nonaktif', 'aktifkan') then
    if p_id is null then
      raise exception 'INPUT_TIDAK_VALID|ID aset wajib diisi';
    end if;
    select * into v_aset from public.aset where id = p_id for update;
    if not found then
      raise exception 'DATA_TIDAK_DITEMUKAN|Aset tidak ditemukan';
    end if;
    if v_mode = 'ubah' then
      select * into v_parsed from public._rpc_parse_aset(p_data);
      update public.aset
        set nama = v_parsed.nama,
            kategori = v_parsed.kategori,
            deskripsi = v_parsed.deskripsi,
            stok_total = v_parsed.stok_total,
            kondisi = v_parsed.kondisi,
            updated_at = now()
        where id = p_id;
    elsif v_mode = 'nonaktif' then
      update public.aset set aktif = false, updated_at = now() where id = p_id;
    else
      update public.aset set aktif = true, updated_at = now() where id = p_id;
    end if;
    return jsonb_build_object('id', p_id);
  end if;

  raise exception 'INPUT_TIDAK_VALID|Mode tidak dikenal';
end;
$$;

create or replace function public.tandai_dipinjam(p_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_row public.peminjaman_aset;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  v_profile := public._rpc_require_admin_pusat();
  select * into v_row from public.peminjaman_aset where id = p_id for update;
  if not found then
    raise exception 'DATA_TIDAK_DITEMUKAN|Peminjaman aset tidak ditemukan';
  end if;
  if v_row.status <> 'disetujui' then
    raise exception 'TRANSISI_TIDAK_VALID|Hanya peminjaman berstatus disetujui yang dapat ditandai dipinjam';
  end if;
  update public.peminjaman_aset
    set status = 'dipinjam', tanggal_ambil = v_today, tanggal_kembali = null, catatan_kondisi_kembali = null, updated_at = now()
    where id = p_id;
  perform public._rpc_tulis_audit('aset'::public.jenis_layanan, p_id, v_profile, 'ditandai_dipinjam', 'pusat', null);
  return jsonb_build_object('id', p_id, 'status', 'dipinjam');
end;
$$;

create or replace function public.tandai_dikembalikan(p_id uuid, p_catatan text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_row public.peminjaman_aset;
  v_catatan text := btrim(coalesce(p_catatan, ''));
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  v_profile := public._rpc_require_admin_pusat();
  select * into v_row from public.peminjaman_aset where id = p_id for update;
  if not found then
    raise exception 'DATA_TIDAK_DITEMUKAN|Peminjaman aset tidak ditemukan';
  end if;
  if v_row.status <> 'dipinjam' then
    raise exception 'TRANSISI_TIDAK_VALID|Hanya peminjaman berstatus dipinjam yang dapat ditandai dikembalikan';
  end if;
  if length(v_catatan) < 5 or length(v_catatan) > 500 then
    raise exception 'CATATAN_WAJIB|Catatan kondisi wajib 5-500 karakter';
  end if;
  update public.peminjaman_aset
    set status = 'dikembalikan',
        tanggal_kembali = v_today,
        catatan_kondisi_kembali = v_catatan,
        updated_at = now()
    where id = p_id;
  perform public._rpc_tulis_audit('aset'::public.jenis_layanan, p_id, v_profile, 'dikembalikan', 'pusat', v_catatan);
  return jsonb_build_object('id', p_id, 'status', 'dikembalikan');
end;
$$;

revoke all on function public.kelola_program_bansos(text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.catat_penyaluran_bansos(uuid, date, text) from public, anon, authenticated;
revoke all on function public.kelola_aset(text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.tandai_dipinjam(uuid) from public, anon, authenticated;
revoke all on function public.tandai_dikembalikan(uuid, text) from public, anon, authenticated;

grant execute on function public.kelola_program_bansos(text, uuid, jsonb) to authenticated;
grant execute on function public.catat_penyaluran_bansos(uuid, date, text) to authenticated;
grant execute on function public.kelola_aset(text, uuid, jsonb) to authenticated;
grant execute on function public.tandai_dipinjam(uuid) to authenticated;
grant execute on function public.tandai_dikembalikan(uuid, text) to authenticated;
