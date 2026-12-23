import type { JenisLayanan, StatusLayanan, Tahap } from '@/types/domain'

export interface StatistikDasborModul {
  total: number
  menunggu_pusat: number
  terlambat: number
  selesai: number
}

export interface BebanKerjaWilayah {
  tipe: 'rt' | 'rw'
  kode: string
  nama: string
  rw_kode: string
  total: number
  menunggu: number
  rata_rata_respons_jam: number | null
}

export interface TrenHarian {
  tanggal: string
  jumlah: number
}

export interface DistribusiStatus {
  layanan: JenisLayanan
  status: StatusLayanan
  jumlah: number
}

export interface PengajuanTerlambat {
  jenis_layanan: JenisLayanan
  id: string
  kode_resi: string
  status: StatusLayanan
  tahap: Tahap | null
  stage_entered_at: string
  nama_pemohon: string
  rt_kode: string | null
  rw_kode: string | null
}

export interface AktivitasTerbaru {
  id: number
  jenis_layanan: JenisLayanan
  pengajuan_id: string
  kode_resi: string | null
  aksi: string
  tahap: Tahap | null
  actor_nama: string | null
  waktu: string
}

export interface StatistikDasbor {
  kpi: {
    per_modul: Record<JenisLayanan, StatistikDasborModul>
    total: number
    menunggu_pusat: number
    terlambat_aktif: number
    selesai: number
    rata_rata_jam: number | null
    tingkat_persetujuan: number | null
  }
  beban_kerja: BebanKerjaWilayah[]
  tren_30_hari: TrenHarian[]
  distribusi_status: DistribusiStatus[]
  terlambat_aktif: PengajuanTerlambat[]
  aktivitas_terbaru: AktivitasTerbaru[]
}
