import { supabase } from '@/lib/supabase'
import type { AuditLog, StatusSurat, SuratKode } from '@/types/domain'
import type {
  DesaPublikInfo,
  JenisSuratRow,
  SuratDetailRow,
  SuratListItem,
  SuratPusatListItem,
} from './types'

export async function fetchJenisSuratList(): Promise<JenisSuratRow[]> {
  const { data, error } = await supabase
    .from('jenis_surat')
    .select('kode, nama, deskripsi, field_schema, persyaratan, template_body')
    .order('kode', { ascending: true })

  if (error) throw error
  return (data ?? []) as JenisSuratRow[]
}

export async function fetchWargaSuratList(wargaId: string): Promise<SuratListItem[]> {
  const { data, error } = await supabase
    .from('surat_pengajuan')
    .select('*, jenis_surat(kode, nama)')
    .eq('warga_id', wargaId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as SuratListItem[]
}

export async function fetchSuratDetail(id: string): Promise<SuratDetailRow | null> {
  const { data, error } = await supabase
    .from('surat_pengajuan')
    .select(
      '*, jenis_surat(kode, nama, deskripsi, field_schema, persyaratan, template_body), pemohon:profiles!warga_id(nama_lengkap, nik, alamat, no_hp, rt(kode, nama), rw(kode, nama))',
    )
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return (data as SuratDetailRow | null) ?? null
}

export async function fetchSuratAuditLog(pengajuanId: string): Promise<AuditLog[]> {
  const { data, error } = await supabase
    .from('audit_log')
    .select('*')
    .eq('jenis_layanan', 'surat')
    .eq('pengajuan_id', pengajuanId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })

  if (error) throw error
  return (data ?? []) as AuditLog[]
}

export interface PusatSuratFilters {
  status?: StatusSurat | ''
  jenis?: SuratKode | ''
  dari?: string
  sampai?: string
}

export async function fetchPusatSuratList(filters: PusatSuratFilters): Promise<SuratPusatListItem[]> {
  let query = supabase
    .from('surat_pengajuan')
    .select(
      '*, jenis_surat(kode, nama), pemohon:profiles!warga_id(nama_lengkap, rt(kode), rw(kode))',
    )
    .order('created_at', { ascending: false })

  if (filters.status) {
    query = query.eq('status', filters.status)
  }
  if (filters.jenis) {
    query = query.eq('jenis_surat_kode', filters.jenis)
  }
  if (filters.dari) {
    query = query.gte('submitted_at', `${filters.dari}T00:00:00+07:00`)
  }
  if (filters.sampai) {
    query = query.lte('submitted_at', `${filters.sampai}T23:59:59+07:00`)
  }

  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as SuratPusatListItem[]
}

export async function fetchDesaPublikInfo(): Promise<DesaPublikInfo> {
  const { data, error } = await supabase.rpc('layanan_publik')
  if (error) throw error
  const payload = data as { desa?: DesaPublikInfo } | null
  if (!payload?.desa) {
    throw new Error('DATA_TIDAK_DITEMUKAN|Informasi penandatangan desa tidak tersedia.')
  }
  return payload.desa
}

export async function ajukanSurat(
  jenisKode: SuratKode,
  dataPayload: Record<string, unknown>,
): Promise<{ id: string; kode_resi: string; status: StatusSurat }> {
  const { data, error } = await supabase.rpc('ajukan_surat', {
    p_jenis_kode: jenisKode,
    p_data: dataPayload,
  })
  if (error) throw error
  return data as { id: string; kode_resi: string; status: StatusSurat }
}

export async function kirimRevisiSurat(
  id: string,
  dataPayload: Record<string, unknown>,
): Promise<{ id: string; status: StatusSurat }> {
  const { data, error } = await supabase.rpc('kirim_revisi', {
    p_jenis: 'surat',
    p_id: id,
    p_data: dataPayload,
  })
  if (error) throw error
  return data as { id: string; status: StatusSurat }
}

export async function batalkanSurat(id: string): Promise<{ id: string; status: 'dibatalkan' }> {
  const { data, error } = await supabase.rpc('batalkan_pengajuan', {
    p_jenis: 'surat',
    p_id: id,
  })
  if (error) throw error
  return data as { id: string; status: 'dibatalkan' }
}
