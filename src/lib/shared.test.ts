import { describe, expect, it } from 'vitest'
import { extractErrorCode, extractErrorMessage } from './errors'
import { formatJam, formatPersen, maskNama, todayWIB } from './format'
import { slaIndicator } from './sla'
import { aksiAdminUntuk, bisaBatalWarga, statusLabel } from './status'

describe('SLA', () => {
  const start = '2026-12-23T00:00:00.000Z'
  const at = (hours: number) => new Date(Date.parse(start) + hours * 60 * 60 * 1000)

  it('uses 75% and 100% as inclusive boundaries', () => {
    expect(slaIndicator('menunggu_rt', start, at(18)).level).toBe('tepat')
    expect(slaIndicator('menunggu_rt', start, at(18.01)).level).toBe('mendekati')
    expect(slaIndicator('menunggu_rt', start, at(24)).level).toBe('mendekati')
    expect(slaIndicator('menunggu_rt', start, at(24.01)).level).toBe('terlambat')
  })

  it('pauses while a request is awaiting a citizen revision', () => {
    expect(slaIndicator('revisi', start, at(100))).toEqual({ level: 'tidak_aktif', persen: null, tenggat: null })
  })
})

describe('status helpers', () => {
  it('uses the issued label for approved letters', () => {
    expect(statusLabel('disetujui', 'surat')).toBe('Surat Terbit')
    expect(statusLabel('disetujui', 'bansos')).toBe('Disetujui')
  })

  it('allows citizen cancellation only before final status', () => {
    expect(bisaBatalWarga('menunggu_rt')).toBe(true)
    expect(bisaBatalWarga('revisi')).toBe(true)
    expect(bisaBatalWarga('selesai')).toBe(false)
    expect(bisaBatalWarga('ditolak')).toBe(false)
  })

  it('offers actions only to the admin for the active stage', () => {
    expect(aksiAdminUntuk('admin_rw', 'menunggu_rw')).toEqual(['setujui', 'minta_revisi', 'tolak'])
    expect(aksiAdminUntuk('admin_rt', 'menunggu_rw')).toEqual([])
    expect(aksiAdminUntuk('warga', 'menunggu_rt')).toEqual([])
  })
})

describe('errors and formatting', () => {
  it('extracts RPC code and shows only the message after the delimiter', () => {
    const error = new Error('KUOTA_PENUH|Kuota program sudah terpenuhi')
    expect(extractErrorCode(error)).toBe('KUOTA_PENUH')
    expect(extractErrorMessage(error)).toBe('Kuota program sudah terpenuhi')
  })

  it('maps common auth and network errors to Indonesian', () => {
    expect(extractErrorMessage(new Error('Invalid login credentials'))).toMatch(/Email atau kata sandi salah/)
    expect(extractErrorMessage(new Error('Failed to fetch'))).toMatch(/Koneksi internet bermasalah/)
  })

  it('formats null values as a dash', () => {
    expect(formatJam(null)).toBe('—')
    expect(formatPersen(null)).toBe('—')
  })

  it('masks names and returns the current WIB date in ISO form', () => {
    expect(maskNama('Budi Santoso')).toBe('B*** S******')
    expect(todayWIB()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
