import type { AuditLog, Pengaduan, PengaduanKategori, Profile, StatusPengaduan } from '@/types/domain'
import type { TimelineItem } from '@/components/workflow'
import { supabase } from '@/lib/supabase'

export const PENGADUAN_KATEGORI: PengaduanKategori[] = [
  'Infrastruktur',
  'Kebersihan & Lingkungan',
  'Pelayanan Publik',
  'Keamanan & Ketertiban',
  'Sosial & Kesejahteraan',
  'Lainnya',
]

export interface PengaduanDenganPemohon extends Pengaduan {
  pemohon?: Pick<Profile, 'nama_lengkap' | 'nik' | 'alamat' | 'no_hp' | 'rt' | 'rw'> | null
}

export async function ambilPengaduan(id: string) {
  const { data, error } = await supabase.from('pengaduan').select('*, pemohon:profiles!warga_id(nama_lengkap,nik,alamat,no_hp,rt(kode,nama),rw(kode,nama))').eq('id', id).maybeSingle()
  if (error) throw error
  return data as PengaduanDenganPemohon | null
}

export async function ambilAuditPengaduan(id: string) {
  const { data, error } = await supabase.from('audit_log').select('*').eq('pengajuan_id', id).order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as AuditLog[]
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

export function statusPengaduan(value: string): StatusPengaduan {
  return value as StatusPengaduan
}
