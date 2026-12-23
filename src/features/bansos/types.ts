import type {
  BansosKategori,
  BansosPendaftaran,
  BansosProgram,
  Rt,
  Rw,
} from '@/types/domain'

export interface ProgramBansosPublik {
  id: string
  nama: string
  kategori: BansosKategori
  deskripsi: string
  syarat: string[]
  kuota: number
  terisi: number
  sisa: number
  periode_mulai: string
  periode_selesai: string
  dibuka: boolean
}

export interface PemohonEmbed {
  nama_lengkap: string
  nik: string
  alamat: string
  no_hp: string | null
  rt: Pick<Rt, 'kode' | 'nama'> | null
  rw: Pick<Rw, 'kode' | 'nama'> | null
}

export interface BansosPendaftaranDetail extends BansosPendaftaran {
  bansos_program: BansosProgram | null
  pemohon: PemohonEmbed | null
}

export interface BansosPendaftaranWargaItem extends BansosPendaftaran {
  bansos_program: Pick<
    BansosProgram,
    'id' | 'nama' | 'kategori' | 'periode_mulai' | 'periode_selesai'
  > | null
}

export interface BansosPendaftarProgramItem extends BansosPendaftaran {
  pemohon: {
    nama_lengkap: string
    nik: string
    rt: Pick<Rt, 'kode'> | null
    rw: Pick<Rw, 'kode'> | null
  } | null
}

export interface BansosPendaftaranSummaryItem {
  id: string
  program_id: string
  status: BansosPendaftaran['status']
}

export interface BansosFormPayload {
  alasan: string
  penghasilan: number
  tanggungan: number
  kondisi_khusus: string | null
}

export interface ProgramBansosPayload {
  nama: string
  kategori: BansosKategori
  deskripsi: string
  syarat: string[]
  kuota: number
  periode_mulai: string
  periode_selesai: string
}
