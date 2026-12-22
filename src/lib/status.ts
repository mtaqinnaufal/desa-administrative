import type { AksiAdmin, JenisLayanan, StatusLayanan, Tahap, UserRole } from '@/types/domain'

export const STATUS_LABEL: Record<StatusLayanan, string> = {
  menunggu_rt: 'Menunggu Verifikasi RT',
  menunggu_rw: 'Menunggu Verifikasi RW',
  menunggu_pusat: 'Menunggu Keputusan Admin Pusat',
  revisi: 'Perlu Revisi Warga',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan',
  disetujui: 'Disetujui',
  selesai: 'Selesai',
  tersalurkan: 'Tersalurkan',
  dipinjam: 'Dipinjam',
  dikembalikan: 'Dikembalikan',
}

export const TAHAP_LABEL: Record<Tahap, string> = {
  rt: 'RT',
  rw: 'RW',
  pusat: 'Admin Pusat',
}

export const AKSI_LABEL: Record<string, string> = {
  diajukan: 'Pengajuan dikirim',
  disetujui_rt: 'Disetujui Admin RT',
  disetujui_rw: 'Disetujui Admin RW',
  disetujui_pusat: 'Disetujui Admin Pusat',
  minta_revisi: 'Diminta revisi',
  revisi_dikirim: 'Revisi dikirim warga',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan warga',
  surat_terbit: 'Surat diterbitkan',
  penyaluran_dicatat: 'Penyaluran dicatat',
  ditandai_dipinjam: 'Aset ditandai dipinjam',
  dikembalikan: 'Aset dikembalikan',
}

export function statusLabel(status: StatusLayanan, jenis?: JenisLayanan): string {
  return status === 'disetujui' && jenis === 'surat' ? 'Surat Terbit' : STATUS_LABEL[status]
}

export function statusTone(status: StatusLayanan): 'green' | 'amber' | 'red' | 'blue' | 'neutral' {
  if (['disetujui', 'selesai', 'tersalurkan', 'dikembalikan'].includes(status)) return 'green'
  if (['menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'dipinjam'].includes(status)) return 'amber'
  if (status === 'ditolak') return 'red'
  if (status === 'revisi') return 'blue'
  return 'neutral'
}

export function tahapDariStatus(status: StatusLayanan): Tahap | null {
  if (status === 'menunggu_rt') return 'rt'
  if (status === 'menunggu_rw') return 'rw'
  if (status === 'menunggu_pusat') return 'pusat'
  return null
}

export function peranUntukTahap(tahap: Tahap): UserRole {
  return tahap === 'rt' ? 'admin_rt' : tahap === 'rw' ? 'admin_rw' : 'admin_pusat'
}

export function homePathUntukRole(role: UserRole): '/app' | '/admin' | '/pusat' {
  if (role === 'warga') return '/app'
  if (role === 'admin_pusat') return '/pusat'
  return '/admin'
}

export function aksiAdminUntuk(role: UserRole, status: StatusLayanan): AksiAdmin[] {
  const tahap = tahapDariStatus(status)
  return tahap && peranUntukTahap(tahap) === role ? ['setujui', 'minta_revisi', 'tolak'] : []
}

export function bisaRevisiWarga(status: StatusLayanan): boolean {
  return status === 'revisi'
}

export function bisaBatalWarga(status: StatusLayanan): boolean {
  return ['menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'revisi'].includes(status)
}

export function finalSukses(jenis: JenisLayanan, status: StatusLayanan): boolean {
  if (jenis === 'surat') return status === 'disetujui'
  if (jenis === 'pengaduan') return status === 'selesai'
  if (jenis === 'bansos') return status === 'disetujui' || status === 'tersalurkan'
  return status === 'disetujui' || status === 'dipinjam' || status === 'dikembalikan'
}
