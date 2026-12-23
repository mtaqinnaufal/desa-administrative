create or replace function public._rpc_is_date(p_text text)
returns boolean
language plpgsql
immutable
set search_path = public, pg_temp
as $$
begin
  if p_text is null or p_text !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    return false;
  end if;
  perform p_text::date;
  return true;
exception when others then
  return false;
end;
$$;

create or replace function public._rpc_tahap_status(p_status text)
returns public.tahap
language sql
immutable
set search_path = public, pg_temp
as $$
  select case p_status
    when 'menunggu_rt' then 'rt'::public.tahap
    when 'menunggu_rw' then 'rw'::public.tahap
    when 'menunggu_pusat' then 'pusat'::public.tahap
    else null
  end
$$;

create or replace function public._rpc_sla_persen(p_status text, p_stage_entered_at timestamptz)
returns numeric
language sql
stable
set search_path = public, pg_temp
as $$
  select case
    when p_status in ('menunggu_rt', 'menunggu_rw', 'menunggu_pusat') and p_stage_entered_at is not null then
      (extract(epoch from (now() - p_stage_entered_at)) / 3600.0
        / case when p_status = 'menunggu_pusat' then 48 else 24 end) * 100
    else null
  end
$$;

create or replace function public._rpc_mask_nama(p_nama text)
returns text
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_clean text := btrim(regexp_replace(coalesce(p_nama, ''), '\s+', ' ', 'g'));
  v_word text;
  v_out text := '';
  v_count int := 0;
begin
  if v_clean = '' then
    return '***';
  end if;
  for v_word in select unnest(string_to_array(v_clean, ' ')) loop
    if v_word = '' then
      continue;
    end if;
    if position('.' in v_word) > 0 then
      continue;
    end if;
    if length(regexp_replace(v_word, '[^A-Za-z]', '', 'g')) <= 1 then
      continue;
    end if;
    if v_count > 0 then
      v_out := v_out || ' ';
    end if;
    v_out := v_out || upper(left(v_word, 1)) || repeat('*', greatest(length(v_word) - 1, 0));
    v_count := v_count + 1;
  end loop;
  if v_out = '' then
    return '***';
  end if;
  return v_out;
end;
$$;

create or replace function public._rpc_random_code(p_len int, p_alphabet text)
returns text
language plpgsql
volatile
set search_path = public, pg_temp
as $$
declare
  v_bytes bytea;
  v_out text := '';
  v_alpha_len int := length(p_alphabet);
  i int;
begin
  if p_len < 1 or v_alpha_len < 1 then
    raise exception 'INPUT_TIDAK_VALID|Panjang kode tidak valid';
  end if;
  v_bytes := extensions.gen_random_bytes(p_len);
  for i in 0..p_len - 1 loop
    v_out := v_out || substr(p_alphabet, (get_byte(v_bytes, i) % v_alpha_len) + 1, 1);
  end loop;
  return v_out;
end;
$$;

create or replace function public._rpc_kode_resi(p_prefix text)
returns text
language plpgsql
volatile
set search_path = public, pg_temp
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_ym text := to_char(now() at time zone 'Asia/Jakarta', 'YYMM');
  v_code text;
  v_exists boolean;
begin
  if p_prefix not in ('SRT', 'ADU', 'BNS', 'ASET') then
    raise exception 'INPUT_TIDAK_VALID|Prefix kode resi tidak dikenal';
  end if;
  loop
    v_code := 'LDS-' || p_prefix || '-' || v_ym || '-' || public._rpc_random_code(6, v_alphabet);
    v_exists := case p_prefix
      when 'SRT' then exists (select 1 from public.surat_pengajuan where kode_resi = v_code)
      when 'ADU' then exists (select 1 from public.pengaduan where kode_resi = v_code)
      when 'BNS' then exists (select 1 from public.bansos_pendaftaran where kode_resi = v_code)
      else exists (select 1 from public.peminjaman_aset where kode_resi = v_code)
    end;
    exit when not v_exists;
  end loop;
  return v_code;
end;
$$;

create or replace function public._rpc_kode_verifikasi()
returns text
language plpgsql
volatile
set search_path = public, pg_temp
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
begin
  loop
    v_code := 'VRF-' || public._rpc_random_code(4, v_alphabet) || '-' || public._rpc_random_code(4, v_alphabet);
    exit when not exists (select 1 from public.surat_pengajuan where kode_verifikasi = v_code);
  end loop;
  return v_code;
end;
$$;

create or replace function public._rpc_next_nomor_surat(p_jenis text)
returns text
language plpgsql
volatile
set search_path = public, pg_temp
as $$
declare
  v_tahun int := extract(year from (now() at time zone 'Asia/Jakarta'))::int;
  v_urut int;
  v_nomor text;
begin
  loop
    insert into public.nomor_surat_counter (jenis_surat_kode, tahun, terakhir)
    values (p_jenis, v_tahun, 1)
    on conflict (jenis_surat_kode, tahun)
    do update set terakhir = public.nomor_surat_counter.terakhir + 1
    returning terakhir into v_urut;

    v_nomor := format('DS-SM/%s/%s/%s', p_jenis, v_tahun, lpad(v_urut::text, 4, '0'));
    exit when not exists (select 1 from public.surat_pengajuan where nomor_surat = v_nomor);
  end loop;
  return v_nomor;
end;
$$;

create or replace function public._rpc_require_profile()
returns public.profiles
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
begin
  if auth.uid() is null then
    raise exception 'AUTH_WAJIB|Silakan masuk terlebih dahulu';
  end if;
  select * into v_profile from public.profiles where id = auth.uid();
  if not found then
    raise exception 'AUTH_WAJIB|Profil pengguna tidak ditemukan';
  end if;
  return v_profile;
end;
$$;

create or replace function public._rpc_to_numeric(p_val jsonb, p_label text)
returns numeric
language plpgsql
immutable
set search_path = public, pg_temp
as $$
begin
  if p_val is null or jsonb_typeof(p_val) = 'null' then
    raise exception 'INPUT_TIDAK_VALID|Field "%" wajib diisi', p_label;
  end if;
  if jsonb_typeof(p_val) = 'number' then
    return (p_val #>> '{}')::numeric;
  end if;
  if jsonb_typeof(p_val) = 'string' and btrim(p_val #>> '{}') ~ '^-?[0-9]+(\.[0-9]+)?$' then
    return btrim(p_val #>> '{}')::numeric;
  end if;
  raise exception 'INPUT_TIDAK_VALID|Field "%" harus berupa angka', p_label;
end;
$$;

create or replace function public._rpc_to_date(p_val jsonb, p_label text)
returns date
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_text text;
begin
  if p_val is null or jsonb_typeof(p_val) = 'null' then
    raise exception 'INPUT_TIDAK_VALID|Field "%" wajib diisi', p_label;
  end if;
  if jsonb_typeof(p_val) <> 'string' then
    raise exception 'TANGGAL_TIDAK_VALID|Tanggal "%" tidak valid', p_label;
  end if;
  v_text := btrim(p_val #>> '{}');
  if not public._rpc_is_date(v_text) then
    raise exception 'TANGGAL_TIDAK_VALID|Tanggal "%" tidak valid', p_label;
  end if;
  return v_text::date;
end;
$$;

create or replace function public._rpc_validasi_surat(p_kode text, p_data jsonb)
returns void
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_fields jsonb;
  v_f jsonb;
  v_key text;
  v_label text;
  v_type text;
  v_val jsonb;
  v_text text;
  v_num numeric;
  v_missing boolean;
  v_required boolean;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'INPUT_TIDAK_VALID|Data surat tidak valid';
  end if;
  select field_schema -> 'fields' into v_fields from public.jenis_surat where kode = p_kode;
  if v_fields is null or jsonb_typeof(v_fields) <> 'array' then
    raise exception 'INPUT_TIDAK_VALID|Jenis surat tidak dikenal';
  end if;
  if jsonb_typeof(p_data -> 'konfirmasi_persyaratan') <> 'boolean'
     or (p_data ->> 'konfirmasi_persyaratan')::boolean is not true then
    raise exception 'INPUT_TIDAK_VALID|Centang konfirmasi persyaratan terlebih dahulu';
  end if;

  for v_f in select * from jsonb_array_elements(v_fields) loop
    v_key := v_f ->> 'key';
    v_label := coalesce(v_f ->> 'label', v_key);
    v_type := v_f ->> 'type';
    v_required := coalesce((v_f ->> 'required')::boolean, false);
    v_val := p_data -> v_key;
    v_missing := (v_val is null) or (jsonb_typeof(v_val) = 'null');

    if v_type in ('text', 'textarea', 'select') then
      if v_missing then
        v_text := '';
      else
        if jsonb_typeof(v_val) <> 'string' then
          raise exception 'INPUT_TIDAK_VALID|Field "%" harus berupa teks', v_label;
        end if;
        v_text := btrim(v_val #>> '{}');
      end if;
      if v_required and length(v_text) = 0 then
        raise exception 'INPUT_TIDAK_VALID|Field "%" wajib diisi', v_label;
      end if;
      if length(v_text) > 0 then
        if v_f ? 'minLength' and length(v_text) < (v_f ->> 'minLength')::int then
          raise exception 'INPUT_TIDAK_VALID|Field "%" minimal % karakter', v_label, (v_f ->> 'minLength')::int;
        end if;
        if v_f ? 'maxLength' and length(v_text) > (v_f ->> 'maxLength')::int then
          raise exception 'INPUT_TIDAK_VALID|Field "%" maksimal % karakter', v_label, (v_f ->> 'maxLength')::int;
        end if;
        if v_type = 'select' then
          if not exists (
            select 1 from jsonb_array_elements_text(v_f -> 'options') opt where opt = v_text
          ) then
            raise exception 'INPUT_TIDAK_VALID|Pilihan "%" tidak valid', v_label;
          end if;
        end if;
        if v_f ? 'pattern' and v_text !~ (v_f ->> 'pattern') then
          raise exception 'INPUT_TIDAK_VALID|Format "%" tidak valid', v_label;
        end if;
      end if;
    elsif v_type = 'number' then
      if v_missing then
        if v_required then
          raise exception 'INPUT_TIDAK_VALID|Field "%" wajib diisi', v_label;
        end if;
      else
        if jsonb_typeof(v_val) = 'number' then
          v_num := (v_val #>> '{}')::numeric;
        elsif jsonb_typeof(v_val) = 'string' and btrim(v_val #>> '{}') ~ '^-?[0-9]+(\.[0-9]+)?$' then
          v_num := btrim(v_val #>> '{}')::numeric;
        else
          raise exception 'INPUT_TIDAK_VALID|Field "%" harus berupa angka', v_label;
        end if;
        if coalesce((v_f ->> 'integer')::boolean, false) and v_num <> trunc(v_num) then
          raise exception 'INPUT_TIDAK_VALID|Field "%" harus bilangan bulat', v_label;
        end if;
        if v_f ? 'min' and v_num < (v_f ->> 'min')::numeric then
          raise exception 'INPUT_TIDAK_VALID|Field "%" minimal %', v_label, (v_f ->> 'min');
        end if;
        if v_f ? 'max' and v_num > (v_f ->> 'max')::numeric then
          raise exception 'INPUT_TIDAK_VALID|Field "%" maksimal %', v_label, (v_f ->> 'max');
        end if;
      end if;
    elsif v_type = 'date' then
      if v_missing then
        if v_required then
          raise exception 'INPUT_TIDAK_VALID|Field "%" wajib diisi', v_label;
        end if;
      else
        if jsonb_typeof(v_val) <> 'string' then
          raise exception 'TANGGAL_TIDAK_VALID|Tanggal "%" tidak valid', v_label;
        end if;
        v_text := btrim(v_val #>> '{}');
        if not public._rpc_is_date(v_text) then
          raise exception 'TANGGAL_TIDAK_VALID|Tanggal "%" tidak valid', v_label;
        end if;
        if coalesce((v_f ->> 'maxToday')::boolean, false) and v_text::date > v_today then
          raise exception 'TANGGAL_TIDAK_VALID|Tanggal "%" tidak boleh di masa depan', v_label;
        end if;
      end if;
    end if;
  end loop;
end;
$$;

create or replace function public._rpc_parse_pengaduan(
  p_data jsonb,
  p_keep_foto boolean default false,
  p_current_foto text default null
)
returns table (
  kategori public.pengaduan_kategori,
  judul text,
  deskripsi text,
  patokan_lokasi text,
  foto_path text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_kategori_text text;
  v_judul text;
  v_deskripsi text;
  v_lokasi text;
  v_foto text;
  v_uid text := auth.uid()::text;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'INPUT_TIDAK_VALID|Data pengaduan tidak valid';
  end if;

  v_kategori_text := btrim(coalesce(p_data ->> 'kategori', ''));
  if v_kategori_text = '' or not exists (
    select 1 from unnest(enum_range(null::public.pengaduan_kategori)) e where e::text = v_kategori_text
  ) then
    raise exception 'INPUT_TIDAK_VALID|Kategori pengaduan tidak valid';
  end if;

  if jsonb_typeof(p_data -> 'judul') <> 'string' then
    raise exception 'INPUT_TIDAK_VALID|Judul wajib diisi';
  end if;
  v_judul := btrim(p_data ->> 'judul');
  if length(v_judul) < 5 or length(v_judul) > 100 then
    raise exception 'INPUT_TIDAK_VALID|Judul harus 5-100 karakter';
  end if;

  if jsonb_typeof(p_data -> 'deskripsi') <> 'string' then
    raise exception 'INPUT_TIDAK_VALID|Deskripsi wajib diisi';
  end if;
  v_deskripsi := btrim(p_data ->> 'deskripsi');
  if length(v_deskripsi) < 20 or length(v_deskripsi) > 2000 then
    raise exception 'INPUT_TIDAK_VALID|Deskripsi harus 20-2000 karakter';
  end if;

  if p_data ? 'patokan_lokasi' and jsonb_typeof(p_data -> 'patokan_lokasi') not in ('null', 'string') then
    raise exception 'INPUT_TIDAK_VALID|Patokan lokasi harus berupa teks';
  end if;
  v_lokasi := nullif(btrim(coalesce(p_data ->> 'patokan_lokasi', '')), '');
  if v_lokasi is not null and length(v_lokasi) > 200 then
    raise exception 'INPUT_TIDAK_VALID|Patokan lokasi maksimal 200 karakter';
  end if;

  if p_data ? 'foto_path' then
    if jsonb_typeof(p_data -> 'foto_path') = 'null' then
      v_foto := null;
    elsif jsonb_typeof(p_data -> 'foto_path') = 'string' then
      v_foto := btrim(p_data ->> 'foto_path');
      if v_foto = '' then
        raise exception 'INPUT_TIDAK_VALID|Foto tidak valid';
      end if;
    else
      raise exception 'INPUT_TIDAK_VALID|Foto tidak valid';
    end if;
  elsif p_keep_foto then
    v_foto := p_current_foto;
  else
    v_foto := null;
  end if;

  if v_foto is not null then
    if v_uid is null or left(v_foto, length(v_uid) + 1) <> v_uid || '/' then
      raise exception 'INPUT_TIDAK_VALID|Foto tidak valid';
    end if;
  end if;

  kategori := v_kategori_text::public.pengaduan_kategori;
  judul := v_judul;
  deskripsi := v_deskripsi;
  patokan_lokasi := v_lokasi;
  foto_path := v_foto;
  return next;
  return;
end;
$$;

create or replace function public._rpc_parse_bansos(p_data jsonb)
returns table (
  alasan text,
  penghasilan numeric,
  tanggungan integer,
  kondisi_khusus text
)
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_alasan text;
  v_penghasilan numeric;
  v_tanggungan numeric;
  v_kondisi text;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'INPUT_TIDAK_VALID|Data pendaftaran tidak valid';
  end if;

  if jsonb_typeof(p_data -> 'alasan') <> 'string' then
    raise exception 'INPUT_TIDAK_VALID|Alasan wajib diisi';
  end if;
  v_alasan := btrim(p_data ->> 'alasan');
  if length(v_alasan) < 20 or length(v_alasan) > 1000 then
    raise exception 'INPUT_TIDAK_VALID|Alasan harus 20-1000 karakter';
  end if;

  v_penghasilan := public._rpc_to_numeric(p_data -> 'penghasilan', 'Penghasilan');
  if v_penghasilan < 0 then
    raise exception 'INPUT_TIDAK_VALID|Penghasilan tidak boleh negatif';
  end if;

  v_tanggungan := public._rpc_to_numeric(p_data -> 'tanggungan', 'Tanggungan');
  if v_tanggungan <> trunc(v_tanggungan) or v_tanggungan < 0 then
    raise exception 'INPUT_TIDAK_VALID|Tanggungan harus bilangan bulat tidak negatif';
  end if;

  if p_data ? 'kondisi_khusus' and jsonb_typeof(p_data -> 'kondisi_khusus') not in ('null', 'string') then
    raise exception 'INPUT_TIDAK_VALID|Kondisi khusus harus berupa teks';
  end if;
  v_kondisi := nullif(btrim(coalesce(p_data ->> 'kondisi_khusus', '')), '');

  alasan := v_alasan;
  penghasilan := v_penghasilan;
  tanggungan := v_tanggungan::int;
  kondisi_khusus := v_kondisi;
  return next;
  return;
end;
$$;

create or replace function public._rpc_parse_peminjaman(p_data jsonb, p_stok_total integer)
returns table (
  jumlah integer,
  tanggal_mulai date,
  tanggal_selesai date,
  keperluan text
)
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
  v_jumlah numeric;
  v_mulai date;
  v_selesai date;
  v_keperluan text;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'INPUT_TIDAK_VALID|Data peminjaman tidak valid';
  end if;

  v_jumlah := public._rpc_to_numeric(p_data -> 'jumlah', 'Jumlah');
  if v_jumlah <> trunc(v_jumlah) or v_jumlah < 1 or v_jumlah > p_stok_total then
    raise exception 'INPUT_TIDAK_VALID|Jumlah harus antara 1 dan %', p_stok_total;
  end if;

  v_mulai := public._rpc_to_date(p_data -> 'tanggal_mulai', 'Tanggal mulai');
  v_selesai := public._rpc_to_date(p_data -> 'tanggal_selesai', 'Tanggal selesai');
  if v_selesai < v_mulai then
    raise exception 'TANGGAL_TIDAK_VALID|Tanggal selesai tidak boleh sebelum tanggal mulai';
  end if;
  if v_mulai < v_today then
    raise exception 'TANGGAL_TIDAK_VALID|Tanggal mulai tidak boleh sebelum hari ini';
  end if;

  if jsonb_typeof(p_data -> 'keperluan') <> 'string' then
    raise exception 'INPUT_TIDAK_VALID|Keperluan wajib diisi';
  end if;
  v_keperluan := btrim(p_data ->> 'keperluan');
  if length(v_keperluan) < 10 or length(v_keperluan) > 500 then
    raise exception 'INPUT_TIDAK_VALID|Keperluan harus 10-500 karakter';
  end if;

  jumlah := v_jumlah::int;
  tanggal_mulai := v_mulai;
  tanggal_selesai := v_selesai;
  keperluan := v_keperluan;
  return next;
  return;
end;
$$;

create or replace function public._rpc_parse_program_bansos(p_data jsonb)
returns table (
  nama text,
  kategori public.bansos_kategori,
  deskripsi text,
  syarat text[],
  kuota integer,
  periode_mulai date,
  periode_selesai date
)
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_nama text;
  v_kategori_text text;
  v_deskripsi text;
  v_syarat text[] := array[]::text[];
  v_item jsonb;
  v_kuota numeric;
  v_mulai date;
  v_selesai date;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'INPUT_TIDAK_VALID|Data program tidak valid';
  end if;

  if jsonb_typeof(p_data -> 'nama') <> 'string' then
    raise exception 'INPUT_TIDAK_VALID|Nama program wajib diisi';
  end if;
  v_nama := btrim(p_data ->> 'nama');
  if length(v_nama) < 3 or length(v_nama) > 150 then
    raise exception 'INPUT_TIDAK_VALID|Nama program harus 3-150 karakter';
  end if;

  v_kategori_text := btrim(coalesce(p_data ->> 'kategori', ''));
  if v_kategori_text = '' or not exists (
    select 1 from unnest(enum_range(null::public.bansos_kategori)) e where e::text = v_kategori_text
  ) then
    raise exception 'INPUT_TIDAK_VALID|Kategori program tidak valid';
  end if;

  if jsonb_typeof(p_data -> 'deskripsi') <> 'string' then
    raise exception 'INPUT_TIDAK_VALID|Deskripsi wajib diisi';
  end if;
  v_deskripsi := btrim(p_data ->> 'deskripsi');
  if length(v_deskripsi) < 1 or length(v_deskripsi) > 1000 then
    raise exception 'INPUT_TIDAK_VALID|Deskripsi harus 1-1000 karakter';
  end if;

  if p_data ? 'syarat' and jsonb_typeof(p_data -> 'syarat') = 'array' then
    if jsonb_array_length(p_data -> 'syarat') > 50 then
      raise exception 'INPUT_TIDAK_VALID|Syarat program maksimal 50 item';
    end if;
    for v_item in select * from jsonb_array_elements(p_data -> 'syarat') loop
      if jsonb_typeof(v_item) <> 'string' then
        raise exception 'INPUT_TIDAK_VALID|Syarat program harus berupa teks';
      end if;
      if length(btrim(v_item #>> '{}')) > 200 then
        raise exception 'INPUT_TIDAK_VALID|Syarat program maksimal 200 karakter per item';
      end if;
      if btrim(v_item #>> '{}') <> '' then
        v_syarat := array_append(v_syarat, btrim(v_item #>> '{}'));
      end if;
    end loop;
  else
    raise exception 'INPUT_TIDAK_VALID|Syarat program harus berupa daftar teks';
  end if;

  v_kuota := public._rpc_to_numeric(p_data -> 'kuota', 'Kuota');
  if v_kuota <> trunc(v_kuota) or v_kuota < 1 then
    raise exception 'INPUT_TIDAK_VALID|Kuota harus bilangan bulat minimal 1';
  end if;

  v_mulai := public._rpc_to_date(p_data -> 'periode_mulai', 'Periode mulai');
  v_selesai := public._rpc_to_date(p_data -> 'periode_selesai', 'Periode selesai');
  if v_selesai < v_mulai then
    raise exception 'TANGGAL_TIDAK_VALID|Tanggal selesai tidak boleh sebelum tanggal mulai';
  end if;

  nama := v_nama;
  kategori := v_kategori_text::public.bansos_kategori;
  deskripsi := v_deskripsi;
  syarat := v_syarat;
  kuota := v_kuota::int;
  periode_mulai := v_mulai;
  periode_selesai := v_selesai;
  return next;
  return;
end;
$$;

create or replace function public._rpc_parse_aset(p_data jsonb)
returns table (
  nama text,
  kategori public.aset_kategori,
  deskripsi text,
  stok_total integer,
  kondisi public.aset_kondisi
)
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_nama text;
  v_kategori_text text;
  v_deskripsi text;
  v_stok numeric;
  v_kondisi_text text;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'INPUT_TIDAK_VALID|Data aset tidak valid';
  end if;

  if jsonb_typeof(p_data -> 'nama') <> 'string' then
    raise exception 'INPUT_TIDAK_VALID|Nama aset wajib diisi';
  end if;
  v_nama := btrim(p_data ->> 'nama');
  if length(v_nama) < 3 or length(v_nama) > 150 then
    raise exception 'INPUT_TIDAK_VALID|Nama aset harus 3-150 karakter';
  end if;

  v_kategori_text := btrim(coalesce(p_data ->> 'kategori', ''));
  if v_kategori_text = '' or not exists (
    select 1 from unnest(enum_range(null::public.aset_kategori)) e where e::text = v_kategori_text
  ) then
    raise exception 'INPUT_TIDAK_VALID|Kategori aset tidak valid';
  end if;

  if jsonb_typeof(p_data -> 'deskripsi') <> 'string' then
    raise exception 'INPUT_TIDAK_VALID|Deskripsi wajib diisi';
  end if;
  v_deskripsi := btrim(p_data ->> 'deskripsi');
  if length(v_deskripsi) < 1 or length(v_deskripsi) > 1000 then
    raise exception 'INPUT_TIDAK_VALID|Deskripsi harus 1-1000 karakter';
  end if;

  v_stok := public._rpc_to_numeric(p_data -> 'stok_total', 'Stok total');
  if v_stok <> trunc(v_stok) or v_stok < 0 then
    raise exception 'INPUT_TIDAK_VALID|Stok total harus bilangan bulat tidak negatif';
  end if;

  v_kondisi_text := btrim(coalesce(p_data ->> 'kondisi', ''));
  if v_kondisi_text = '' or not exists (
    select 1 from unnest(enum_range(null::public.aset_kondisi)) e where e::text = v_kondisi_text
  ) then
    raise exception 'INPUT_TIDAK_VALID|Kondisi aset tidak valid';
  end if;

  nama := v_nama;
  kategori := v_kategori_text::public.aset_kategori;
  deskripsi := v_deskripsi;
  stok_total := v_stok::int;
  kondisi := v_kondisi_text::public.aset_kondisi;
  return next;
  return;
end;
$$;

create or replace function public._rpc_pengajuan_unified()
returns table (
  jenis_layanan text,
  id uuid,
  kode_resi text,
  warga_id uuid,
  status text,
  stage_entered_at timestamptz,
  submitted_at timestamptz,
  decision_at timestamptz,
  is_final_sukses boolean,
  is_ditolak boolean,
  is_waiting boolean
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    'surat'::text,
    s.id,
    s.kode_resi,
    s.warga_id,
    s.status::text,
    s.stage_entered_at,
    s.submitted_at,
    case
      when s.status = 'disetujui' then (
        select min(a.created_at) from public.audit_log a
        where a.jenis_layanan = 'surat' and a.pengajuan_id = s.id and a.aksi = 'surat_terbit'
      )
      when s.status = 'ditolak' then (
        select min(a.created_at) from public.audit_log a
        where a.jenis_layanan = 'surat' and a.pengajuan_id = s.id and a.aksi = 'ditolak'
      )
      else null
    end,
    (s.status = 'disetujui'),
    (s.status = 'ditolak'),
    (s.status in ('menunggu_rt', 'menunggu_rw', 'menunggu_pusat'))
  from public.surat_pengajuan s
  union all
  select
    'pengaduan'::text,
    p.id,
    p.kode_resi,
    p.warga_id,
    p.status::text,
    p.stage_entered_at,
    p.submitted_at,
    case
      when p.status = 'selesai' then (
        select min(a.created_at) from public.audit_log a
        where a.jenis_layanan = 'pengaduan' and a.pengajuan_id = p.id and a.aksi = 'disetujui_pusat'
      )
      when p.status = 'ditolak' then (
        select min(a.created_at) from public.audit_log a
        where a.jenis_layanan = 'pengaduan' and a.pengajuan_id = p.id and a.aksi = 'ditolak'
      )
      else null
    end,
    (p.status = 'selesai'),
    (p.status = 'ditolak'),
    (p.status in ('menunggu_rt', 'menunggu_rw', 'menunggu_pusat'))
  from public.pengaduan p
  union all
  select
    'bansos'::text,
    b.id,
    b.kode_resi,
    b.warga_id,
    b.status::text,
    b.stage_entered_at,
    b.submitted_at,
    case
      when b.status in ('disetujui', 'tersalurkan') then (
        select min(a.created_at) from public.audit_log a
        where a.jenis_layanan = 'bansos' and a.pengajuan_id = b.id and a.aksi = 'disetujui_pusat'
      )
      when b.status = 'ditolak' then (
        select min(a.created_at) from public.audit_log a
        where a.jenis_layanan = 'bansos' and a.pengajuan_id = b.id and a.aksi = 'ditolak'
      )
      else null
    end,
    (b.status in ('disetujui', 'tersalurkan')),
    (b.status = 'ditolak'),
    (b.status in ('menunggu_rt', 'menunggu_rw', 'menunggu_pusat'))
  from public.bansos_pendaftaran b
  union all
  select
    'aset'::text,
    pa.id,
    pa.kode_resi,
    pa.warga_id,
    pa.status::text,
    pa.stage_entered_at,
    pa.submitted_at,
    case
      when pa.status in ('disetujui', 'dipinjam', 'dikembalikan') then (
        select min(a.created_at) from public.audit_log a
        where a.jenis_layanan = 'aset' and a.pengajuan_id = pa.id and a.aksi = 'disetujui_pusat'
      )
      when pa.status = 'ditolak' then (
        select min(a.created_at) from public.audit_log a
        where a.jenis_layanan = 'aset' and a.pengajuan_id = pa.id and a.aksi = 'ditolak'
      )
      else null
    end,
    (pa.status in ('disetujui', 'dipinjam', 'dikembalikan')),
    (pa.status = 'ditolak'),
    (pa.status in ('menunggu_rt', 'menunggu_rw', 'menunggu_pusat'))
  from public.peminjaman_aset pa
$$;

revoke all on function public._rpc_is_date(text) from public, anon, authenticated;
revoke all on function public._rpc_tahap_status(text) from public, anon, authenticated;
revoke all on function public._rpc_sla_persen(text, timestamptz) from public, anon, authenticated;
revoke all on function public._rpc_mask_nama(text) from public, anon, authenticated;
revoke all on function public._rpc_random_code(int, text) from public, anon, authenticated;
revoke all on function public._rpc_kode_resi(text) from public, anon, authenticated;
revoke all on function public._rpc_kode_verifikasi() from public, anon, authenticated;
revoke all on function public._rpc_next_nomor_surat(text) from public, anon, authenticated;
revoke all on function public._rpc_require_profile() from public, anon, authenticated;
revoke all on function public._rpc_to_numeric(jsonb, text) from public, anon, authenticated;
revoke all on function public._rpc_to_date(jsonb, text) from public, anon, authenticated;
revoke all on function public._rpc_validasi_surat(text, jsonb) from public, anon, authenticated;
revoke all on function public._rpc_parse_pengaduan(jsonb, boolean, text) from public, anon, authenticated;
revoke all on function public._rpc_parse_bansos(jsonb) from public, anon, authenticated;
revoke all on function public._rpc_parse_peminjaman(jsonb, integer) from public, anon, authenticated;
revoke all on function public._rpc_parse_program_bansos(jsonb) from public, anon, authenticated;
revoke all on function public._rpc_parse_aset(jsonb) from public, anon, authenticated;
revoke all on function public._rpc_pengajuan_unified() from public, anon, authenticated;
