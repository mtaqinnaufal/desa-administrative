create or replace function public.ketersediaan_aset(
  p_aset_id uuid,
  p_tanggal_mulai date,
  p_tanggal_selesai date
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_aset public.aset;
  v_terpakai int;
begin
  perform public._rpc_require_profile();
  if p_tanggal_mulai is null or p_tanggal_selesai is null then
    raise exception 'TANGGAL_TIDAK_VALID|Tanggal mulai dan tanggal selesai wajib diisi';
  end if;
  if p_tanggal_selesai < p_tanggal_mulai then
    raise exception 'TANGGAL_TIDAK_VALID|Tanggal selesai tidak boleh sebelum tanggal mulai';
  end if;
  select * into v_aset from public.aset where id = p_aset_id;
  if not found then
    raise exception 'DATA_TIDAK_DITEMUKAN|Aset tidak ditemukan';
  end if;
  select coalesce(sum(jumlah), 0)::int into v_terpakai
  from public.peminjaman_aset
  where aset_id = p_aset_id
    and status in ('disetujui', 'dipinjam')
    and tanggal_mulai <= p_tanggal_selesai
    and tanggal_selesai >= p_tanggal_mulai;
  return jsonb_build_object(
    'stok_total', v_aset.stok_total,
    'terpakai', v_terpakai,
    'tersedia', greatest(v_aset.stok_total - v_terpakai, 0),
    'aktif', v_aset.aktif
  );
end;
$$;

create or replace function public.layanan_publik()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_penandatangan text;
  v_jenis jsonb;
begin
  select nama_lengkap into v_penandatangan
  from public.profiles
  where role = 'admin_pusat'
  order by created_at
  limit 1;
  v_penandatangan := coalesce(v_penandatangan, 'Kepala Desa Sumbermakmur');

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'kode', js.kode,
      'nama', js.nama,
      'deskripsi', js.deskripsi,
      'persyaratan', to_jsonb(js.persyaratan)
    )
    order by array_position(array['SKD', 'SKTM', 'SKU', 'SPN', 'SKL', 'SKCK'], js.kode)
  ), '[]'::jsonb)
  into v_jenis
  from public.jenis_surat js;

  return jsonb_build_object(
    'desa', jsonb_build_object(
      'nama', 'Desa Sumbermakmur',
      'kecamatan', 'Sukamaju',
      'kabupaten', 'Cendana',
      'penandatangan', v_penandatangan
    ),
    'sla', jsonb_build_object('rt', 24, 'rw', 24, 'pusat', 48),
    'jenis_surat', v_jenis,
    'layanan', jsonb_build_array(
      jsonb_build_object('kode', 'surat', 'nama', 'Permohonan Surat', 'deskripsi', 'Pengajuan surat keterangan dan surat pengantar desa secara daring.'),
      jsonb_build_object('kode', 'pengaduan', 'nama', 'Pengaduan Warga', 'deskripsi', 'Pelaporan masalah infrastruktur, lingkungan, keamanan, dan pelayanan publik.'),
      jsonb_build_object('kode', 'bansos', 'nama', 'Bantuan Sosial', 'deskripsi', 'Pendaftaran program bantuan sosial desa.'),
      jsonb_build_object('kode', 'aset', 'nama', 'Peminjaman Aset', 'deskripsi', 'Peminjaman aset dan perlengkapan desa.')
    )
  );
end;
$$;

create or replace function public.program_bansos_publik()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', p.id,
      'nama', p.nama,
      'kategori', p.kategori,
      'deskripsi', p.deskripsi,
      'syarat', to_jsonb(p.syarat),
      'kuota', p.kuota,
      'terisi', coalesce(t.terisi, 0),
      'sisa', greatest(p.kuota - coalesce(t.terisi, 0), 0),
      'periode_mulai', p.periode_mulai,
      'periode_selesai', p.periode_selesai,
      'dibuka', p.dibuka
    )
    order by p.created_at, p.id
  ), '[]'::jsonb)
  from public.bansos_program p
  left join lateral (
    select count(*)::int as terisi
    from public.bansos_pendaftaran b
    where b.program_id = p.id and b.status in ('disetujui', 'tersalurkan')
  ) t on true
$$;

create or replace function public.aset_publik()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', a.id,
      'nama', a.nama,
      'kategori', a.kategori,
      'deskripsi', a.deskripsi,
      'stok_total', a.stok_total,
      'kondisi', a.kondisi,
      'aktif', a.aktif
    )
    order by a.kategori, a.nama
  ), '[]'::jsonb)
  from public.aset a
  where a.aktif = true
$$;

create or replace function public.verifikasi_surat(p_kode text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_kode text := upper(btrim(coalesce(p_kode, '')));
  v_jenis_kode text;
  v_jenis_nama text;
  v_nomor text;
  v_tanggal date;
  v_nama text;
begin
  if v_kode = '' then
    return jsonb_build_object('ditemukan', false);
  end if;
  select s.jenis_surat_kode, js.nama, s.nomor_surat, s.tanggal_terbit, p.nama_lengkap
  into v_jenis_kode, v_jenis_nama, v_nomor, v_tanggal, v_nama
  from public.surat_pengajuan s
  join public.jenis_surat js on js.kode = s.jenis_surat_kode
  join public.profiles p on p.id = s.warga_id
  where upper(btrim(s.kode_verifikasi)) = v_kode
    and s.status = 'disetujui'
  limit 1;
  if not found then
    return jsonb_build_object('ditemukan', false);
  end if;
  return jsonb_build_object(
    'ditemukan', true,
    'jenis_kode', v_jenis_kode,
    'jenis_nama', v_jenis_nama,
    'nomor_surat', v_nomor,
    'tanggal_terbit', v_tanggal,
    'desa', 'Desa Sumbermakmur',
    'nama_disamarkan', public._rpc_mask_nama(v_nama)
  );
end;
$$;

create or replace function public.lacak_pengajuan(p_kode text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_kode text := upper(btrim(coalesce(p_kode, '')));
  v_jenis text;
  v_id uuid;
  v_kode_resi text;
  v_status text;
  v_linimasa jsonb;
begin
  if v_kode = '' then
    return jsonb_build_object('ditemukan', false);
  end if;
  select 'surat', s.id, s.kode_resi, s.status::text
  into v_jenis, v_id, v_kode_resi, v_status
  from public.surat_pengajuan s
  where upper(btrim(s.kode_resi)) = v_kode
  limit 1;
  if v_jenis is null then
    select 'pengaduan', p.id, p.kode_resi, p.status::text
    into v_jenis, v_id, v_kode_resi, v_status
    from public.pengaduan p
    where upper(btrim(p.kode_resi)) = v_kode
    limit 1;
  end if;
  if v_jenis is null then
    select 'bansos', b.id, b.kode_resi, b.status::text
    into v_jenis, v_id, v_kode_resi, v_status
    from public.bansos_pendaftaran b
    where upper(btrim(b.kode_resi)) = v_kode
    limit 1;
  end if;
  if v_jenis is null then
    select 'aset', pa.id, pa.kode_resi, pa.status::text
    into v_jenis, v_id, v_kode_resi, v_status
    from public.peminjaman_aset pa
    where upper(btrim(pa.kode_resi)) = v_kode
    limit 1;
  end if;
  if v_jenis is null then
    return jsonb_build_object('ditemukan', false);
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object('tahap', a.tahap, 'aksi', a.aksi, 'waktu', a.created_at)
    order by a.created_at asc, a.id asc
  ), '[]'::jsonb)
  into v_linimasa
  from public.audit_log a
  where a.jenis_layanan = v_jenis::public.jenis_layanan
    and a.pengajuan_id = v_id;

  return jsonb_build_object(
    'ditemukan', true,
    'jenis_layanan', v_jenis,
    'kode_resi', v_kode_resi,
    'status', v_status,
    'linimasa', v_linimasa
  );
end;
$$;

create or replace function public.statistik_publik()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_per_modul jsonb;
  v_total int;
  v_final int;
  v_ditolak int;
  v_rata numeric;
  v_approval numeric;
  v_kategori jsonb;
begin
  select coalesce(jsonb_object_agg(
    m.jenis,
    jsonb_build_object(
      'total', coalesce(k.total, 0),
      'final_sukses', coalesce(k.final_sukses, 0)
    )
  ), '{}'::jsonb)
  into v_per_modul
  from (values ('surat'), ('pengaduan'), ('bansos'), ('aset')) m(jenis)
  left join (
    select u.jenis_layanan as jenis,
           count(*)::int as total,
           count(*) filter (where u.is_final_sukses)::int as final_sukses
    from public._rpc_pengajuan_unified() u
    group by u.jenis_layanan
  ) k on k.jenis = m.jenis;

  select count(*)::int,
         count(*) filter (where is_final_sukses)::int,
         count(*) filter (where is_ditolak)::int
  into v_total, v_final, v_ditolak
  from public._rpc_pengajuan_unified();

  select round(avg(extract(epoch from (decision_at - submitted_at)) / 3600.0)::numeric, 2)
  into v_rata
  from public._rpc_pengajuan_unified()
  where (is_final_sukses or is_ditolak) and decision_at is not null;

  v_approval := case
    when (v_final + v_ditolak) = 0 then null
    else round((v_final::numeric * 100.0) / (v_final + v_ditolak), 2)
  end;

  select coalesce(jsonb_agg(
    jsonb_build_object('kategori', cat.kategori, 'total', cat.total, 'selesai', cat.selesai)
    order by cat.ord
  ), '[]'::jsonb)
  into v_kategori
  from (
    select e.kategori,
           e.ord,
           (select count(*)::int from public.pengaduan p where p.kategori = e.kategori) as total,
           (select count(*)::int from public.pengaduan p where p.kategori = e.kategori and p.status = 'selesai') as selesai
    from unnest(enum_range(null::public.pengaduan_kategori)) with ordinality as e(kategori, ord)
  ) cat;

  return jsonb_build_object(
    'per_modul', v_per_modul,
    'total', v_total,
    'rata_rata_jam', v_rata,
    'tingkat_persetujuan', v_approval,
    'pengaduan_per_kategori', v_kategori
  );
end;
$$;

create or replace function public.statistik_wilayah()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_tipe text;
  v_kode text;
  v_nama text;
  v_waiting text;
  v_s_surat int := 0;
  v_s_pengaduan int := 0;
  v_s_bansos int := 0;
  v_s_aset int := 0;
  v_mendekati int := 0;
  v_terlambat int := 0;
  v_selesai_30 int := 0;
begin
  v_profile := public._rpc_require_profile();
  if v_profile.role not in ('admin_rt', 'admin_rw', 'admin_pusat') then
    raise exception 'AKSES_DITOLAK|Hanya admin wilayah atau Admin Pusat yang dapat mengakses statistik ini';
  end if;

  if v_profile.role = 'admin_rt' then
    v_tipe := 'rt';
    v_waiting := 'menunggu_rt';
    select coalesce(rt.kode, '-'), coalesce(rt.kode || ' / ' || rw.kode, rt.kode, '-')
    into v_kode, v_nama
    from public.rt rt
    left join public.rw rw on rw.id = rt.rw_id
    where rt.id = v_profile.rt_id;
    v_kode := coalesce(v_kode, '-');
    v_nama := coalesce(v_nama, '-');
  elsif v_profile.role = 'admin_rw' then
    v_tipe := 'rw';
    v_waiting := 'menunggu_rw';
    select coalesce(rw.kode, '-'), coalesce(rw.kode || ' / Desa Sumbermakmur', rw.kode, '-')
    into v_kode, v_nama
    from public.rw rw
    where rw.id = v_profile.rw_id;
    v_kode := coalesce(v_kode, '-');
    v_nama := coalesce(v_nama, '-');
  else
    v_tipe := 'pusat';
    v_waiting := 'menunggu_pusat';
    v_kode := 'DESA';
    v_nama := 'Desa Sumbermakmur';
  end if;

  with scoped as (
    select u.*
    from public._rpc_pengajuan_unified() u
    join public.profiles p on p.id = u.warga_id
    where case v_profile.role
      when 'admin_rt' then p.rt_id = v_profile.rt_id
      when 'admin_rw' then p.rw_id = v_profile.rw_id
      else true
    end
  )
  select
    count(*) filter (where u.jenis_layanan = 'surat' and u.status = v_waiting)::int,
    count(*) filter (where u.jenis_layanan = 'pengaduan' and u.status = v_waiting)::int,
    count(*) filter (where u.jenis_layanan = 'bansos' and u.status = v_waiting)::int,
    count(*) filter (where u.jenis_layanan = 'aset' and u.status = v_waiting)::int,
    count(*) filter (
      where u.status = v_waiting
        and public._rpc_sla_persen(u.status, u.stage_entered_at) > 75
        and public._rpc_sla_persen(u.status, u.stage_entered_at) <= 100
    )::int,
    count(*) filter (
      where u.status = v_waiting
        and public._rpc_sla_persen(u.status, u.stage_entered_at) > 100
    )::int,
    count(*) filter (
      where u.is_final_sukses
        and u.decision_at is not null
        and u.decision_at >= now() - interval '30 days'
    )::int
  into v_s_surat, v_s_pengaduan, v_s_bansos, v_s_aset, v_mendekati, v_terlambat, v_selesai_30
  from scoped u;

  return jsonb_build_object(
    'lingkup', jsonb_build_object('tipe', v_tipe, 'kode', v_kode, 'nama', v_nama),
    'menunggu', jsonb_build_object(
      'surat', v_s_surat,
      'pengaduan', v_s_pengaduan,
      'bansos', v_s_bansos,
      'aset', v_s_aset,
      'total', v_s_surat + v_s_pengaduan + v_s_bansos + v_s_aset
    ),
    'mendekati_tenggat', v_mendekati,
    'terlambat', v_terlambat,
    'selesai_30_hari', v_selesai_30
  );
end;
$$;

create or replace function public.statistik_dasbor()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_per_modul jsonb;
  v_total int := 0;
  v_menunggu_pusat int := 0;
  v_terlambat_aktif int := 0;
  v_selesai int := 0;
  v_ditolak int := 0;
  v_rata numeric;
  v_approval numeric;
  v_beban jsonb;
  v_tren jsonb;
  v_dist jsonb;
  v_terlambat jsonb;
  v_aktivitas jsonb;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  v_profile := public._rpc_require_admin_pusat();

  select coalesce(jsonb_object_agg(
    m.jenis,
    jsonb_build_object(
      'total', coalesce(k.total, 0),
      'menunggu_pusat', coalesce(k.menunggu_pusat, 0),
      'terlambat', coalesce(k.terlambat, 0),
      'selesai', coalesce(k.selesai, 0)
    )
  ), '{}'::jsonb)
  into v_per_modul
  from (values ('surat'), ('pengaduan'), ('bansos'), ('aset')) m(jenis)
  left join (
    select u.jenis_layanan as jenis,
           count(*)::int as total,
           count(*) filter (where u.status = 'menunggu_pusat')::int as menunggu_pusat,
           count(*) filter (
             where u.is_waiting and public._rpc_sla_persen(u.status, u.stage_entered_at) > 100
           )::int as terlambat,
           count(*) filter (where u.is_final_sukses)::int as selesai
    from public._rpc_pengajuan_unified() u
    group by u.jenis_layanan
  ) k on k.jenis = m.jenis;

  select count(*)::int,
         count(*) filter (where status = 'menunggu_pusat')::int,
         count(*) filter (where is_waiting and public._rpc_sla_persen(status, stage_entered_at) > 100)::int,
         count(*) filter (where is_final_sukses)::int,
         count(*) filter (where is_ditolak)::int
  into v_total, v_menunggu_pusat, v_terlambat_aktif, v_selesai, v_ditolak
  from public._rpc_pengajuan_unified();

  select round(avg(extract(epoch from (decision_at - submitted_at)) / 3600.0)::numeric, 2)
  into v_rata
  from public._rpc_pengajuan_unified()
  where (is_final_sukses or is_ditolak) and decision_at is not null;

  v_approval := case
    when (v_selesai + v_ditolak) = 0 then null
    else round((v_selesai::numeric * 100.0) / (v_selesai + v_ditolak), 2)
  end;

  with regions as (
    select 'rt'::text as tipe, rt.kode, rt.nama, rw.kode as rw_kode, rt.id as rt_id, null::uuid as rw_id
    from public.rt rt
    join public.rw rw on rw.id = rt.rw_id
    union all
    select 'rw'::text, rw.kode, rw.nama, rw.kode, null::uuid, rw.id
    from public.rw rw
  ),
  totals as (
    select r.tipe, r.rt_id, r.rw_id,
      (select count(*)::int
       from public._rpc_pengajuan_unified() u
       join public.profiles p on p.id = u.warga_id
       where (r.tipe = 'rt' and p.rt_id = r.rt_id)
          or (r.tipe = 'rw' and p.rw_id = r.rw_id)) as total,
      (select count(*)::int
       from public._rpc_pengajuan_unified() u
       join public.profiles p on p.id = u.warga_id
       where (r.tipe = 'rt' and p.rt_id = r.rt_id and u.status = 'menunggu_rt')
          or (r.tipe = 'rw' and p.rw_id = r.rw_id and u.status = 'menunggu_rw')) as menunggu
    from regions r
  ),
  audit_seq as (
    select a.id, a.jenis_layanan, a.pengajuan_id, a.tahap, a.created_at,
           lag(a.created_at) over (
             partition by a.jenis_layanan, a.pengajuan_id order by a.created_at, a.id
           ) as prev_at
    from public.audit_log a
  ),
  responses as (
    select 'rt'::text as tipe, pr.rt_id as region_id,
           avg(extract(epoch from (asq.created_at - asq.prev_at)) / 3600.0) as avg_resp
    from audit_seq asq
    join public._rpc_pengajuan_unified() u on u.jenis_layanan = asq.jenis_layanan::text and u.id = asq.pengajuan_id
    join public.profiles pr on pr.id = u.warga_id
    where asq.tahap = 'rt' and asq.prev_at is not null
    group by pr.rt_id
    union all
    select 'rw'::text, pr.rw_id,
           avg(extract(epoch from (asq.created_at - asq.prev_at)) / 3600.0)
    from audit_seq asq
    join public._rpc_pengajuan_unified() u on u.jenis_layanan = asq.jenis_layanan::text and u.id = asq.pengajuan_id
    join public.profiles pr on pr.id = u.warga_id
    where asq.tahap = 'rw' and asq.prev_at is not null
    group by pr.rw_id
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'tipe', r.tipe,
      'kode', r.kode,
      'nama', r.nama,
      'rw_kode', r.rw_kode,
      'total', t.total,
      'menunggu', t.menunggu,
      'rata_rata_respons_jam', case
        when resp.avg_resp is null then null
        else round(resp.avg_resp::numeric, 2)
      end
    )
    order by case r.tipe when 'rt' then 1 else 2 end, r.kode
  ), '[]'::jsonb)
  into v_beban
  from regions r
  join totals t
    on t.tipe = r.tipe
   and t.rt_id is not distinct from r.rt_id
   and t.rw_id is not distinct from r.rw_id
  left join responses resp
    on resp.tipe = r.tipe
   and resp.region_id = case when r.tipe = 'rt' then r.rt_id else r.rw_id end;

  with days as (
    select generate_series(v_today - 29, v_today, interval '1 day')::date as tanggal
  ),
  counts as (
    select (submitted_at at time zone 'Asia/Jakarta')::date as tanggal, count(*)::int as jumlah
    from public._rpc_pengajuan_unified()
    group by 1
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'tanggal', to_char(d.tanggal, 'YYYY-MM-DD'),
      'jumlah', coalesce(c.jumlah, 0)
    )
    order by d.tanggal
  ), '[]'::jsonb)
  into v_tren
  from days d
  left join counts c on c.tanggal = d.tanggal;

  with dist as (
    select 'surat'::text as layanan, status::text as status, count(*)::int as jumlah
    from public.surat_pengajuan group by status
    union all
    select 'pengaduan', status::text, count(*)::int from public.pengaduan group by status
    union all
    select 'bansos', status::text, count(*)::int from public.bansos_pendaftaran group by status
    union all
    select 'aset', status::text, count(*)::int from public.peminjaman_aset group by status
  )
  select coalesce(jsonb_agg(
    jsonb_build_object('layanan', layanan, 'status', status, 'jumlah', jumlah)
    order by case layanan
      when 'surat' then 1
      when 'pengaduan' then 2
      when 'bansos' then 3
      else 4
    end, status
  ), '[]'::jsonb)
  into v_dist
  from dist
  where jumlah > 0;

  with late as (
    select u.jenis_layanan, u.id, u.kode_resi, u.status, u.stage_entered_at,
           pr.nama_lengkap, rt.kode as rt_kode, rw.kode as rw_kode,
           extract(epoch from (now() - u.stage_entered_at)) / 3600.0
             - case u.status when 'menunggu_pusat' then 48 else 24 end as lewat_jam
    from public._rpc_pengajuan_unified() u
    join public.profiles pr on pr.id = u.warga_id
    left join public.rt rt on rt.id = pr.rt_id
    left join public.rw rw on rw.id = pr.rw_id
    where u.is_waiting and public._rpc_sla_persen(u.status, u.stage_entered_at) > 100
    order by lewat_jam desc, u.stage_entered_at asc
    limit 20
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'jenis_layanan', jenis_layanan,
      'id', id,
      'kode_resi', kode_resi,
      'status', status,
      'tahap', public._rpc_tahap_status(status),
      'stage_entered_at', stage_entered_at,
      'nama_pemohon', nama_lengkap,
      'rt_kode', rt_kode,
      'rw_kode', rw_kode
    )
    order by lewat_jam desc
  ), '[]'::jsonb)
  into v_terlambat
  from late;

  with recent as (
    select a.id, a.jenis_layanan, a.pengajuan_id, a.aksi, a.tahap, a.actor_nama, a.created_at,
           case a.jenis_layanan
             when 'surat' then (select kode_resi from public.surat_pengajuan where id = a.pengajuan_id)
             when 'pengaduan' then (select kode_resi from public.pengaduan where id = a.pengajuan_id)
             when 'bansos' then (select kode_resi from public.bansos_pendaftaran where id = a.pengajuan_id)
             when 'aset' then (select kode_resi from public.peminjaman_aset where id = a.pengajuan_id)
           end as kode_resi
    from public.audit_log a
    order by a.created_at desc, a.id desc
    limit 10
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', id,
      'jenis_layanan', jenis_layanan,
      'pengajuan_id', pengajuan_id,
      'kode_resi', kode_resi,
      'aksi', aksi,
      'tahap', tahap,
      'actor_nama', actor_nama,
      'waktu', created_at
    )
    order by created_at desc, id desc
  ), '[]'::jsonb)
  into v_aktivitas
  from recent;

  return jsonb_build_object(
    'kpi', jsonb_build_object(
      'per_modul', v_per_modul,
      'total', v_total,
      'menunggu_pusat', v_menunggu_pusat,
      'terlambat_aktif', v_terlambat_aktif,
      'selesai', v_selesai,
      'rata_rata_jam', v_rata,
      'tingkat_persetujuan', v_approval
    ),
    'beban_kerja', v_beban,
    'tren_30_hari', v_tren,
    'distribusi_status', v_dist,
    'terlambat_aktif', v_terlambat,
    'aktivitas_terbaru', v_aktivitas
  );
end;
$$;

revoke all on function public.ketersediaan_aset(uuid, date, date) from public, anon, authenticated;
revoke all on function public.layanan_publik() from public, anon, authenticated;
revoke all on function public.program_bansos_publik() from public, anon, authenticated;
revoke all on function public.aset_publik() from public, anon, authenticated;
revoke all on function public.verifikasi_surat(text) from public, anon, authenticated;
revoke all on function public.lacak_pengajuan(text) from public, anon, authenticated;
revoke all on function public.statistik_publik() from public, anon, authenticated;
revoke all on function public.statistik_wilayah() from public, anon, authenticated;
revoke all on function public.statistik_dasbor() from public, anon, authenticated;

grant execute on function public.ketersediaan_aset(uuid, date, date) to authenticated;
grant execute on function public.layanan_publik() to anon, authenticated;
grant execute on function public.program_bansos_publik() to anon, authenticated;
grant execute on function public.aset_publik() to anon, authenticated;
grant execute on function public.verifikasi_surat(text) to anon, authenticated;
grant execute on function public.lacak_pengajuan(text) to anon, authenticated;
grant execute on function public.statistik_publik() to anon, authenticated;
grant execute on function public.statistik_wilayah() to authenticated;
grant execute on function public.statistik_dasbor() to authenticated;
