import { describe, expect, it } from 'vitest'
import { buildDistribusiChartData, enrichBebanKerja, formatTanggalPendek } from './utils'

describe('dasbor-pusat utils', () => {
  it('buildDistribusiChartData mengelompokkan status per modul dengan benar', () => {
    const result = buildDistribusiChartData([
      { layanan: 'surat', status: 'menunggu_rt', jumlah: 2 },
      { layanan: 'surat', status: 'disetujui', jumlah: 3 },
      { layanan: 'surat', status: 'ditolak', jumlah: 1 },
      { layanan: 'pengaduan', status: 'revisi', jumlah: 2 },
      { layanan: 'pengaduan', status: 'selesai', jumlah: 4 },
      { layanan: 'bansos', status: 'tersalurkan', jumlah: 5 },
      { layanan: 'aset', status: 'dipinjam', jumlah: 1 },
      { layanan: 'aset', status: 'dibatalkan', jumlah: 2 },
    ])

    expect(result).toHaveLength(4)
    expect(result[0]).toMatchObject({
      layanan: 'surat',
      menunggu: 2,
      revisi: 0,
      selesai: 3,
      ditolak_batal: 1,
      total: 6,
    })
    expect(result[1]).toMatchObject({
      layanan: 'pengaduan',
      menunggu: 0,
      revisi: 2,
      selesai: 4,
      ditolak_batal: 0,
      total: 6,
    })
    expect(result[2]).toMatchObject({
      layanan: 'bansos',
      selesai: 5,
      total: 5,
    })
    expect(result[3]).toMatchObject({
      layanan: 'aset',
      selesai: 1,
      ditolak_batal: 2,
      total: 3,
    })
  })

  it('enrichBebanKerja menandai wilayah dengan terlambat aktif atau respons lambat', () => {
    const rows = enrichBebanKerja(
      [
        {
          tipe: 'rt',
          kode: 'RT 001',
          nama: 'RT 001',
          rw_kode: 'RW 01',
          total: 5,
          menunggu: 2,
          rata_rata_respons_jam: 12,
        },
        {
          tipe: 'rt',
          kode: 'RT 003',
          nama: 'RT 003',
          rw_kode: 'RW 02',
          total: 4,
          menunggu: 1,
          rata_rata_respons_jam: 30,
        },
        {
          tipe: 'rw',
          kode: 'RW 01',
          nama: 'RW 01',
          rw_kode: 'RW 01',
          total: 5,
          menunggu: 0,
          rata_rata_respons_jam: null,
        },
      ],
      [
        {
          jenis_layanan: 'surat',
          id: 'u1',
          kode_resi: 'LDS-SRT-2612-ABCDEF',
          status: 'menunggu_rt',
          tahap: 'rt',
          stage_entered_at: '2026-12-20T00:00:00Z',
          nama_pemohon: 'Budi',
          rt_kode: 'RT 001',
          rw_kode: 'RW 01',
        },
      ],
    )

    expect(rows[0].status_beban).toBe('tinggi')
    expect(rows[0].terlambat_count).toBe(1)
    expect(rows[1].status_beban).toBe('perhatian')
    expect(rows[1].alasan_sorot).toBe('Respons > 24 jam')
    expect(rows[2].status_beban).toBe('normal')
  })

  it('formatTanggalPendek memformat YYYY-MM-DD', () => {
    expect(formatTanggalPendek('2026-12-23')).toMatch(/23/)
  })
})
