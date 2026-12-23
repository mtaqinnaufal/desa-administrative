import { supabase } from '@/lib/supabase'
import type { JenisLayanan, StatusLayanan, Tahap } from '@/types/domain'

export interface LayananPublik {
  desa: { nama: string; kecamatan: string; kabupaten: string; penandatangan: string }
  sla: { rt: number; rw: number; pusat: number }
  jenis_surat: { kode: string; nama: string; deskripsi: string; persyaratan: string[] }[]
  layanan: { kode: JenisLayanan; nama: string; deskripsi: string }[]
}

export interface StatistikPublik {
  per_modul: Record<JenisLayanan, { total: number; final_sukses: number }>
  total: number
  rata_rata_jam: number | null
  tingkat_persetujuan: number | null
  pengaduan_per_kategori: { kategori: string; total: number; selesai: number }[]
}

export interface ProgramPublik {
  id: string; nama: string; kategori: string; deskripsi: string; syarat: string[]
  kuota: number; terisi: number; sisa: number; periode_mulai: string; periode_selesai: string; dibuka: boolean
}

export interface AsetPublik {
  id: string; nama: string; kategori: string; deskripsi: string; stok_total: number; kondisi: string; aktif: boolean
}

export interface LacakPublik {
  ditemukan: boolean
  jenis_layanan?: JenisLayanan
  kode_resi?: string
  status?: StatusLayanan
  linimasa?: { tahap: Tahap | null; aksi: string; waktu: string }[]
}

async function rpcData<T>(name: string, args?: Record<string, string>): Promise<T> {
  const { data, error } = args
    ? await supabase.rpc(name as 'lacak_pengajuan', args as { p_kode: string })
    : await supabase.rpc(name as 'layanan_publik')
  if (error) throw error
  return data as T
}

export const fetchLayananPublik = () => rpcData<LayananPublik>('layanan_publik')
export const fetchStatistikPublik = () => rpcData<StatistikPublik>('statistik_publik')
export const fetchProgramPublik = () => rpcData<ProgramPublik[]>('program_bansos_publik')
export const fetchAsetPublik = () => rpcData<AsetPublik[]>('aset_publik')
export const lacakPengajuan = (kode: string) => rpcData<LacakPublik>('lacak_pengajuan', { p_kode: kode })
