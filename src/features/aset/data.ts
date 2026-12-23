import type {
  Aset,
  AsetKategori,
  AsetKondisi,
  AuditLog,
  KetersediaanAset,
  PeminjamanAset,
  Profile,
} from '@/types/domain'
import type { TimelineItem } from '@/components/workflow'
import { supabase } from '@/lib/supabase'

export const ASET_KATEGORI: AsetKategori[] = [
  'Tenda & Perlengkapan Acara',
  'Furnitur',
  'Elektronik & Sound System',
  'Alat Masak',
  'Alat Olahraga',
  'Lainnya',
]

export const ASET_KONDISI: AsetKondisi[] = ['Baik', 'Rusak ringan', 'Rusak berat']

export interface AsetEmbed extends PeminjamanAset {
  aset: Aset | null
}

export interface PeminjamanDetail extends AsetEmbed {
  pemohon?: Pick<Profile, 'nama_lengkap' | 'nik' | 'alamat' | 'no_hp' | 'rt' | 'rw'> | null
}

export async function fetchKatalogAktif(): Promise<Aset[]> {
  const { data, error } = await supabase.from('aset').select('*').eq('aktif', true).order('kategori').order('nama')
  if (error) throw error
  return (data ?? []) as Aset[]
}

export async function fetchSemuaAset(): Promise<Aset[]> {
  const { data, error } = await supabase.from('aset').select('*').order('kategori').order('nama')
  if (error) throw error
  return (data ?? []) as Aset[]
}

export async function fetchPeminjamanWarga(wargaId: string): Promise<AsetEmbed[]> {
  const { data, error } = await supabase
    .from('peminjaman_aset')
    .select('*, aset(*)')
    .eq('warga_id', wargaId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as AsetEmbed[]
}

export async function fetchSemuaPeminjaman(): Promise<PeminjamanDetail[]> {
  const { data, error } = await supabase
    .from('peminjaman_aset')
    .select('*, aset(*), pemohon:profiles!warga_id(nama_lengkap,nik,alamat,no_hp,rt(kode,nama),rw(kode,nama))')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as PeminjamanDetail[]
}

export async function fetchPeminjamanDetail(id: string): Promise<PeminjamanDetail | null> {
  const { data, error } = await supabase
    .from('peminjaman_aset')
    .select('*, aset(*), pemohon:profiles!warga_id(nama_lengkap,nik,alamat,no_hp,rt(kode,nama),rw(kode,nama))')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return (data as PeminjamanDetail | null) ?? null
}

export async function fetchAuditPeminjaman(id: string): Promise<AuditLog[]> {
  const { data, error } = await supabase
    .from('audit_log')
    .select('*')
    .eq('jenis_layanan', 'aset')
    .eq('pengajuan_id', id)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
  if (error) throw error
  return (data ?? []) as AuditLog[]
}

export async function fetchKetersediaanAset(asetId: string, mulai: string, selesai: string): Promise<KetersediaanAset> {
  const { data, error } = await supabase.rpc('ketersediaan_aset', {
    p_aset_id: asetId,
    p_tanggal_mulai: mulai,
    p_tanggal_selesai: selesai,
  })
  if (error) throw error
  return data as KetersediaanAset
}

export function auditKeTimeline(items: AuditLog[]): TimelineItem[] {
  return items.map((item) => ({
    key: item.id,
    waktu: item.created_at,
    aksi: item.aksi,
    tahap: item.tahap,
    aktor: item.actor_nama,
    actorPeran: item.actor_peran,
    catatan: item.catatan,
  }))
}
