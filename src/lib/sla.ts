import type { SlaLevel, StatusLayanan, Tahap } from '@/types/domain'
import { tahapDariStatus } from './status'

export const SLA_JAM: Record<Tahap, number> = { rt: 24, rw: 24, pusat: 48 }

export const SLA_LABEL: Record<SlaLevel, string> = {
  tepat: 'Tepat waktu',
  mendekati: 'Mendekati tenggat',
  terlambat: 'Terlambat',
  tidak_aktif: '—',
}

export interface SlaIndicator {
  level: SlaLevel
  persen: number | null
  tenggat: string | null
}

export function slaIndicator(status: StatusLayanan, stageEnteredAt: string, now = new Date()): SlaIndicator {
  const tahap = tahapDariStatus(status)
  if (!tahap) return { level: 'tidak_aktif', persen: null, tenggat: null }
  const started = new Date(stageEnteredAt)
  if (Number.isNaN(started.getTime())) return { level: 'tidak_aktif', persen: null, tenggat: null }
  const deadline = new Date(started.getTime() + SLA_JAM[tahap] * 60 * 60 * 1000)
  const persen = Math.max(0, ((now.getTime() - started.getTime()) / (SLA_JAM[tahap] * 60 * 60 * 1000)) * 100)
  return { level: persen <= 75 ? 'tepat' : persen <= 100 ? 'mendekati' : 'terlambat', persen, tenggat: deadline.toISOString() }
}

export function slaLevelTahap(tahap: Tahap, mulaiIso: string, selesaiIso: string): SlaLevel {
  const mulai = new Date(mulaiIso).getTime()
  const selesai = new Date(selesaiIso).getTime()
  if (!Number.isFinite(mulai) || !Number.isFinite(selesai)) return 'tidak_aktif'
  const persen = Math.max(0, ((selesai - mulai) / (SLA_JAM[tahap] * 60 * 60 * 1000)) * 100)
  return persen <= 75 ? 'tepat' : persen <= 100 ? 'mendekati' : 'terlambat'
}
