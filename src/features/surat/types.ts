import type { Profile, Rt, Rw, SuratKode, SuratPengajuan } from '@/types/domain'

export interface FieldSchemaItem {
  key: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'date' | 'select'
  required?: boolean
  minLength?: number
  maxLength?: number
  min?: number
  max?: number
  integer?: boolean
  pattern?: string
  options?: string[]
  maxToday?: boolean
  defaultFromProfile?: keyof Pick<Profile, 'alamat' | 'nama_lengkap' | 'nik'>
}

export interface FieldSchema {
  fields: FieldSchemaItem[]
}

export interface JenisSuratRow {
  kode: SuratKode
  nama: string
  deskripsi: string
  field_schema: FieldSchema
  persyaratan: string[]
  template_body: string
}

export interface PemohonEmbed {
  nama_lengkap: string
  nik: string
  alamat: string
  no_hp: string | null
  rt: Pick<Rt, 'kode' | 'nama'> | null
  rw: Pick<Rw, 'kode' | 'nama'> | null
}

export interface SuratDetailRow extends SuratPengajuan {
  jenis_surat: JenisSuratRow | null
  pemohon: PemohonEmbed | null
}

export interface SuratListItem extends SuratPengajuan {
  jenis_surat: Pick<JenisSuratRow, 'kode' | 'nama'> | null
}

export interface SuratPusatListItem extends SuratPengajuan {
  jenis_surat: Pick<JenisSuratRow, 'kode' | 'nama'> | null
  pemohon: {
    nama_lengkap: string
    rt: Pick<Rt, 'kode'> | null
    rw: Pick<Rw, 'kode'> | null
  } | null
}

export interface DesaPublikInfo {
  nama: string
  kecamatan: string
  kabupaten: string
  penandatangan: string
}

export interface VerifikasiSuratResult {
  ditemukan: boolean
  jenis_kode?: SuratKode
  jenis_nama?: string
  nomor_surat?: string
  tanggal_terbit?: string
  desa?: string
  nama_disamarkan?: string
}
