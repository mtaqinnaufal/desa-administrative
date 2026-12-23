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
    order by lewat_jam desc, stage_entered_at asc, jenis_layanan asc, id asc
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
    order by lewat_jam desc, stage_entered_at asc, jenis_layanan asc, id asc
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
