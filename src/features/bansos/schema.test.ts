import { describe, expect, it } from 'vitest'
import {
  bansosPendaftaranSchema,
  createCatatPenyaluranSchema,
  isProgramOpenForRegistration,
  parseSyaratLines,
  programBansosSchema,
  toBansosFormPayload,
  toProgramBansosPayload,
} from './schema'

describe('bansos schema & helpers', () => {
  it('checks program open eligibility against dibuka and WIB date', () => {
    const base = {
      dibuka: true,
      periode_mulai: '2026-12-01',
      periode_selesai: '2026-12-31',
    }
    expect(isProgramOpenForRegistration(base, '2026-12-15')).toEqual({
      eligible: true,
      reason: null,
    })
    expect(isProgramOpenForRegistration({ ...base, dibuka: false }, '2026-12-15').eligible).toBe(
      false,
    )
    expect(isProgramOpenForRegistration(base, '2026-11-30').eligible).toBe(false)
    expect(isProgramOpenForRegistration(base, '2027-01-01').eligible).toBe(false)
  })

  it('validates bansos pendaftaran form and serializes payload', () => {
    const invalid = bansosPendaftaranSchema.safeParse({
      alasan: 'terlalu singkat',
      penghasilan: -100,
      tanggungan: 1.5,
      kondisi_khusus: '',
    })
    expect(invalid.success).toBe(false)

    const valid = bansosPendaftaranSchema.parse({
      alasan: 'Saya membutuhkan bantuan sembako untuk keluarga bulan ini.',
      penghasilan: '1500000',
      tanggungan: '3',
      kondisi_khusus: '  ',
    })
    expect(toBansosFormPayload(valid)).toEqual({
      alasan: 'Saya membutuhkan bantuan sembako untuk keluarga bulan ini.',
      penghasilan: 1500000,
      tanggungan: 3,
      kondisi_khusus: null,
    })
  })

  it('validates program bansos form including periode order and syarat lines', () => {
    const badDates = programBansosSchema.safeParse({
      nama: 'Bantuan Sembako',
      kategori: 'Sembako',
      deskripsi: 'Paket sembako bulanan',
      syaratText: 'KTP\nKK',
      kuota: 10,
      periode_mulai: '2026-12-20',
      periode_selesai: '2026-12-10',
    })
    expect(badDates.success).toBe(false)

    const parsed = programBansosSchema.parse({
      nama: 'Bantuan Sembako',
      kategori: 'Sembako',
      deskripsi: 'Paket sembako bulanan',
      syaratText: 'KTP pemohon\n\nKK pemohon\n',
      kuota: '25',
      periode_mulai: '2026-12-01',
      periode_selesai: '2026-12-31',
    })
    expect(parseSyaratLines('a\n\nb')).toEqual(['a', 'b'])
    expect(toProgramBansosPayload(parsed)).toEqual({
      nama: 'Bantuan Sembako',
      kategori: 'Sembako',
      deskripsi: 'Paket sembako bulanan',
      syarat: ['KTP pemohon', 'KK pemohon'],
      kuota: 25,
      periode_mulai: '2026-12-01',
      periode_selesai: '2026-12-31',
    })
  })

  it('validates catat penyaluran date cannot be in future', () => {
    const schema = createCatatPenyaluranSchema('2026-12-23')
    expect(schema.safeParse({ tanggal: '2026-12-24', catatan: '' }).success).toBe(false)
    expect(schema.safeParse({ tanggal: '2026-12-23', catatan: 'Diserahkan langsung' }).success).toBe(
      true,
    )
  })
})
