import { supabase } from '@/lib/supabase'
import type { AuditLog, StatusBansos } from '@/types/domain'
import type {
  BansosFormPayload,
  BansosPendaftarProgramItem,
  BansosPendaftaranDetail,
  BansosPendaftaranSummaryItem,
  BansosPendaftaranWargaItem,
  ProgramBansosPayload,
  ProgramBansosPublik,
} from './types'

export async function fetchProgramBansosPublik(): Promise<ProgramBansosPublik[]> {
  const { data, error } = await supabase.rpc('program_bansos_publik')
  if (error) throw error
  return (Array.isArray(data) ? data : []) as ProgramBansosPublik[]
}

export async function fetchWargaBansosList(wargaId: string): Promise<BansosPendaftaranWargaItem[]> {
  const { data, error } = await supabase
    .from('bansos_pendaftaran')
    .select('*, bansos_program(id, nama, kategori, periode_mulai, periode_selesai)')
    .eq('warga_id', wargaId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as BansosPendaftaranWargaItem[]
}

export async function fetchBansosDetail(id: string): Promise<BansosPendaftaranDetail | null> {
  const { data, error } = await supabase
    .from('bansos_pendaftaran')
    .select(
      '*, bansos_program(*), pemohon:profiles!warga_id(nama_lengkap, nik, alamat, no_hp, rt(kode, nama), rw(kode, nama))',
    )
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return (data as BansosPendaftaranDetail | null) ?? null
}

export async function fetchBansosAuditLog(pengajuanId: string): Promise<AuditLog[]> {
  const { data, error } = await supabase
    .from('audit_log')
    .select('*')
    .eq('jenis_layanan', 'bansos')
    .eq('pengajuan_id', pengajuanId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })

  if (error) throw error
  return (data ?? []) as AuditLog[]
}

export async function fetchAllBansosPendaftaranSummary(): Promise<BansosPendaftaranSummaryItem[]> {
  const { data, error } = await supabase
    .from('bansos_pendaftaran')
    .select('id, program_id, status')

  if (error) throw error
  return (data ?? []) as BansosPendaftaranSummaryItem[]
}

export async function fetchProgramPendaftarList(
  programId: string,
  statusFilter?: StatusBansos | '',
): Promise<BansosPendaftarProgramItem[]> {
  let query = supabase
    .from('bansos_pendaftaran')
    .select('*, pemohon:profiles!warga_id(nama_lengkap, nik, rt(kode), rw(kode))')
    .eq('program_id', programId)
    .order('created_at', { ascending: false })

  if (statusFilter) {
    query = query.eq('status', statusFilter)
  }

  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as BansosPendaftarProgramItem[]
}

export async function daftarBansos(
  programId: string,
  payload: BansosFormPayload,
): Promise<{ id: string; kode_resi: string; status: StatusBansos }> {
  const { data, error } = await supabase.rpc('daftar_bansos', {
    p_program_id: programId,
    p_data: payload,
  })
  if (error) throw error
  return data as { id: string; kode_resi: string; status: StatusBansos }
}

export async function kirimRevisiBansos(
  id: string,
  payload: BansosFormPayload,
): Promise<{ id: string; status: StatusBansos }> {
  const { data, error } = await supabase.rpc('kirim_revisi', {
    p_jenis: 'bansos',
    p_id: id,
    p_data: payload,
  })
  if (error) throw error
  return data as { id: string; status: StatusBansos }
}

export async function batalkanBansos(id: string): Promise<{ id: string; status: 'dibatalkan' }> {
  const { data, error } = await supabase.rpc('batalkan_pengajuan', {
    p_jenis: 'bansos',
    p_id: id,
  })
  if (error) throw error
  return data as { id: string; status: 'dibatalkan' }
}

export async function kelolaProgramBansos(
  mode: 'buat' | 'ubah' | 'buka' | 'tutup',
  id: string | null,
  payload?: ProgramBansosPayload,
): Promise<{ id: string }> {
  const { data, error } = await supabase.rpc('kelola_program_bansos', {
    p_mode: mode,
    p_id: id,
    p_data: payload ?? {},
  })
  if (error) throw error
  return data as { id: string }
}

export async function catatPenyaluranBansos(
  id: string,
  tanggal: string,
  catatan?: string,
): Promise<{ id: string; status: 'tersalurkan' }> {
  const { data, error } = await supabase.rpc('catat_penyaluran_bansos', {
    p_id: id,
    p_tanggal: tanggal,
    p_catatan: catatan?.trim() ? catatan.trim() : null,
  })
  if (error) throw error
  return data as { id: string; status: 'tersalurkan' }
}
