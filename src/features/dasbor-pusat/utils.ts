import type { JenisLayanan } from '@/types/domain'
import type { BebanKerjaWilayah, DistribusiStatus, PengajuanTerlambat } from './types'

export const LAYANAN_ORDER: JenisLayanan[] = ['surat', 'pengaduan', 'bansos', 'aset']

export const LAYANAN_LABEL: Record<JenisLayanan, string> = {
  surat: 'Surat Keterangan',
  pengaduan: 'Pengaduan',
  bansos: 'Bantuan Sosial',
  aset: 'Peminjaman Aset',
}

export const LAYANAN_SINGKAT: Record<JenisLayanan, string> = {
  surat: 'Surat',
  pengaduan: 'Pengaduan',
  bansos: 'Bansos',
  aset: 'Aset',
}

export interface DistribusiChartRow {
  layanan: JenisLayanan
  label: string
  menunggu: number
  revisi: number
  selesai: number
  ditolak_batal: number
  total: number
}

const STATUS_MENUNGGU = new Set(['menunggu_rt', 'menunggu_rw', 'menunggu_pusat'])
const STATUS_SELESAI = new Set(['disetujui', 'selesai', 'tersalurkan', 'dipinjam', 'dikembalikan'])
const STATUS_DITOLAK_BATAL = new Set(['ditolak', 'dibatalkan'])

export function buildDistribusiChartData(items: DistribusiStatus[]): DistribusiChartRow[] {
  const map = new Map<JenisLayanan, DistribusiChartRow>()
  for (const jenis of LAYANAN_ORDER) {
    map.set(jenis, {
      layanan: jenis,
      label: LAYANAN_SINGKAT[jenis],
      menunggu: 0,
      revisi: 0,
      selesai: 0,
      ditolak_batal: 0,
      total: 0,
    })
  }

  for (const item of items) {
    const row = map.get(item.layanan)
    if (!row) continue
    row.total += item.jumlah
    if (STATUS_MENUNGGU.has(item.status)) {
      row.menunggu += item.jumlah
    } else if (item.status === 'revisi') {
      row.revisi += item.jumlah
    } else if (STATUS_SELESAI.has(item.status)) {
      row.selesai += item.jumlah
    } else if (STATUS_DITOLAK_BATAL.has(item.status)) {
      row.ditolak_batal += item.jumlah
    }
  }

  return LAYANAN_ORDER.map((jenis) => map.get(jenis)!)
}

export type WilayahStatus = 'tinggi' | 'perhatian' | 'normal'

export interface BebanKerjaEnriched extends BebanKerjaWilayah {
  terlambat_count: number
  status_beban: WilayahStatus
  alasan_sorot: string | null
}

/**
 * Menandai wilayah dengan beban antrean atau keterlambatan tinggi agar
 * tidak hanya mengandalkan warna, melainkan juga label teks & ikon.
 */
export function enrichBebanKerja(
  beban: BebanKerjaWilayah[],
  terlambatAktif: PengajuanTerlambat[],
): BebanKerjaEnriched[] {
  const terlambatPerRt = new Map<string, number>()
  const terlambatPerRw = new Map<string, number>()

  for (const item of terlambatAktif) {
    if (item.tahap === 'rt' && item.rt_kode) {
      terlambatPerRt.set(item.rt_kode, (terlambatPerRt.get(item.rt_kode) ?? 0) + 1)
    } else if (item.tahap === 'rw' && item.rw_kode) {
      terlambatPerRw.set(item.rw_kode, (terlambatPerRw.get(item.rw_kode) ?? 0) + 1)
    }
  }

  return beban.map((row) => {
    const terlambatCount =
      row.tipe === 'rt'
        ? (terlambatPerRt.get(row.kode) ?? 0)
        : (terlambatPerRw.get(row.kode) ?? 0)

    const responsLambat = row.rata_rata_respons_jam !== null && row.rata_rata_respons_jam > 24

    let statusBeban: WilayahStatus = 'normal'
    let alasan: string | null = null

    if (terlambatCount > 0) {
      statusBeban = 'tinggi'
      alasan = `${terlambatCount} terlambat aktif`
    } else if (row.menunggu >= 3 || responsLambat) {
      statusBeban = 'perhatian'
      alasan = responsLambat ? 'Respons > 24 jam' : `${row.menunggu} menunggu`
    }

    return {
      ...row,
      terlambat_count: terlambatCount,
      status_beban: statusBeban,
      alasan_sorot: alasan,
    }
  })
}

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Jakarta',
})

export function formatTanggalPendek(yyyyMmDd: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(yyyyMmDd)) {
    const [year, month, day] = yyyyMmDd.split('-').map(Number)
    return shortDateFormatter.format(new Date(Date.UTC(year, month - 1, day, 12)))
  }
  return yyyyMmDd
}
