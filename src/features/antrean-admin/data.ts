import { supabase } from '@/lib/supabase'
import type { JenisLayanan, StatusLayanan } from '@/types/domain'

export interface AntreanItem {
  id: string
  kode_resi: string
  status: StatusLayanan
  stage_entered_at: string
  submitted_at: string
  created_at: string
  nama_pemohon: string
  modul: JenisLayanan
  judul?: string
  ringkasan?: string
}

interface WilayahStats {
  lingkup: { tipe: string; kode: string; nama: string }
  menunggu: Record<JenisLayanan, number> & { total: number }
  mendekati_tenggat: number
  terlambat: number
  selesai_30_hari: number
}

const TABLES: { modul: JenisLayanan; table: string; columns: string }[] = [
  { modul: 'surat', table: 'surat_pengajuan', columns: 'id,kode_resi,status,stage_entered_at,submitted_at,created_at,pemohon:profiles!warga_id(nama_lengkap),jenis_surat(nama)' },
  { modul: 'pengaduan', table: 'pengaduan', columns: 'id,kode_resi,status,stage_entered_at,submitted_at,created_at,judul,pemohon:profiles!warga_id(nama_lengkap)' },
  { modul: 'bansos', table: 'bansos_pendaftaran', columns: 'id,kode_resi,status,stage_entered_at,submitted_at,created_at,pemohon:profiles!warga_id(nama_lengkap),bansos_program(nama)' },
  { modul: 'aset', table: 'peminjaman_aset', columns: 'id,kode_resi,status,stage_entered_at,submitted_at,created_at,pemohon:profiles!warga_id(nama_lengkap),aset(nama)' },
]

type RawRow = Record<string, unknown> & {
  id: string; kode_resi: string; status: StatusLayanan; stage_entered_at: string; submitted_at: string; created_at: string
  pemohon?: { nama_lengkap?: string } | null
  judul?: string
  jenis_surat?: { nama?: string } | null
  bansos_program?: { nama?: string } | null
  aset?: { nama?: string } | null
}

async function fetchModuleQueue(modul: JenisLayanan, table: string, columns: string, statuses?: string[]): Promise<AntreanItem[]> {
  let query = supabase.from(table).select(columns).order('stage_entered_at', { ascending: true })
  if (statuses?.length) query = query.in('status', statuses)
  const { data, error } = await query
  if (error) throw error
  return ((data ?? []) as unknown as RawRow[]).map((row) => ({
    id: row.id,
    kode_resi: row.kode_resi,
    status: row.status,
    stage_entered_at: row.stage_entered_at,
    submitted_at: row.submitted_at,
    created_at: row.created_at,
    nama_pemohon: row.pemohon?.nama_lengkap ?? 'Nama tidak tersedia',
    modul,
    judul: row.judul,
    ringkasan: row.jenis_surat?.nama ?? row.bansos_program?.nama ?? row.aset?.nama,
  }))
}

export async function fetchAntrean(role: 'admin_rt' | 'admin_rw' | 'admin_pusat', module?: JenisLayanan | '', status?: StatusLayanan | '') {
  const stage = role === 'admin_rt' ? 'menunggu_rt' : role === 'admin_rw' ? 'menunggu_rw' : 'menunggu_pusat'
  const selected = TABLES.filter((item) => !module || item.modul === module)
  const results = await Promise.all(selected.map((item) => fetchModuleQueue(item.modul, item.table, item.columns, [stage])))
  return results.flat().filter((item) => !status || item.status === status).sort((a, b) => Date.parse(a.stage_entered_at) - Date.parse(b.stage_entered_at))
}

export async function fetchStatistikWilayah(): Promise<WilayahStats> {
  const { data, error } = await supabase.rpc('statistik_wilayah')
  if (error) throw error
  return data as WilayahStats
}

export function detailPath(item: AntreanItem): string {
  return `/admin/${item.modul}/${item.id}`
}

export const ANTREAN_MODULES = TABLES.map(({ modul }) => modul)
