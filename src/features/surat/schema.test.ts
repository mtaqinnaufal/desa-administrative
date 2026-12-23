import { describe, expect, it } from 'vitest'
import {
  buildDefaultValues,
  renderTemplateBody,
  serializeSuratPayload,
  validateSuratForm,
} from './schema'
import type { FieldSchemaItem } from './types'

const skdFields: FieldSchemaItem[] = [
  { key: 'keperluan', label: 'Keperluan', type: 'text', required: true, minLength: 5, maxLength: 200 },
  {
    key: 'alamat_domisili',
    label: 'Alamat Domisili',
    type: 'textarea',
    required: true,
    minLength: 10,
    maxLength: 300,
    defaultFromProfile: 'alamat',
  },
  { key: 'lama_menetap_tahun', label: 'Lama Menetap (tahun)', type: 'number', required: true, min: 0, max: 100, integer: true },
]

const sklFields: FieldSchemaItem[] = [
  { key: 'nama_anak', label: 'Nama Anak', type: 'text', required: true, minLength: 3, maxLength: 150 },
  { key: 'jenis_kelamin', label: 'Jenis Kelamin', type: 'select', required: true, options: ['Laki-laki', 'Perempuan'] },
  { key: 'tanggal_lahir', label: 'Tanggal Lahir', type: 'date', required: true, maxToday: true },
]

describe('surat schema & validation', () => {
  it('fills defaultFromProfile and existing data properly', () => {
    const defaults = buildDefaultValues(skdFields, {
      nama_lengkap: 'Budi',
      nik: '3201010101900001',
      alamat: 'Jl. Mawar No. 10, RT 001',
    })
    expect(defaults.alamat_domisili).toBe('Jl. Mawar No. 10, RT 001')
    expect(defaults.keperluan).toBe('')
  })

  it('rejects empty required fields and missing confirmation', () => {
    const errors = validateSuratForm(skdFields, { keperluan: 'abc', alamat_domisili: '', lama_menetap_tahun: '-1' }, false)
    expect(errors.keperluan).toContain('minimal 5')
    expect(errors.alamat_domisili).toContain('wajib diisi')
    expect(errors.lama_menetap_tahun).toContain('minimal 0')
    expect(errors.konfirmasi_persyaratan).toBeDefined()
  })

  it('rejects future date when maxToday is true', () => {
    const errors = validateSuratForm(
      sklFields,
      { nama_anak: 'Ani', jenis_kelamin: 'Perempuan', tanggal_lahir: '2026-12-25' },
      true,
      '2026-12-23',
    )
    expect(errors.tanggal_lahir).toContain('masa depan')
  })

  it('serializes numbers and renders template body', () => {
    const payload = serializeSuratPayload(
      skdFields,
      { keperluan: 'Melamar pekerjaan', alamat_domisili: 'Jl. Mawar No. 10, Desa Sumbermakmur', lama_menetap_tahun: '12' },
      true,
    )
    expect(payload.lama_menetap_tahun).toBe(12)
    expect(payload.konfirmasi_persyaratan).toBe(true)

    const rendered = renderTemplateBody(
      'Pemohon {{nama_lengkap}} menetap {{lama_menetap_tahun}} tahun untuk {{keperluan}}.',
      { nama_lengkap: 'Budi Santoso', nik: '123', alamat: 'Jl. Mawar' },
      skdFields,
      payload,
    )
    expect(rendered).toBe('Pemohon Budi Santoso menetap 12 tahun untuk Melamar pekerjaan.')
  })
})
