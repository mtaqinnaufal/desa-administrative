import { z } from 'zod'
import { todayWIB } from '@/lib/format'
import type { BansosKategori } from '@/types/domain'
import type { BansosFormPayload, ProgramBansosPayload, ProgramBansosPublik } from './types'

export const BANSOS_KATEGORI_OPTIONS: BansosKategori[] = [
  'Sembako',
  'Pendidikan',
  'Kesehatan',
  'Bencana/Darurat',
  'Lainnya',
]

export function isProgramOpenForRegistration(
  program: Pick<ProgramBansosPublik, 'dibuka' | 'periode_mulai' | 'periode_selesai'>,
  today = todayWIB(),
): { eligible: boolean; reason: string | null } {
  if (!program.dibuka) {
    return { eligible: false, reason: 'Pendaftaran program sedang ditutup.' }
  }
  if (today < program.periode_mulai) {
    return { eligible: false, reason: 'Periode pendaftaran program belum dimulai.' }
  }
  if (today > program.periode_selesai) {
    return { eligible: false, reason: 'Periode pendaftaran program telah berakhir.' }
  }
  return { eligible: true, reason: null }
}

export const bansosPendaftaranSchema = z.object({
  alasan: z
    .string()
    .trim()
    .min(20, 'Alasan/kebutuhan minimal 20 karakter.')
    .max(1000, 'Alasan/kebutuhan maksimal 1000 karakter.'),
  penghasilan: z.coerce
    .number({ invalid_type_error: 'Penghasilan bulanan harus berupa angka.' })
    .finite('Penghasilan bulanan tidak valid.')
    .min(0, 'Penghasilan bulanan tidak boleh negatif.'),
  tanggungan: z.coerce
    .number({ invalid_type_error: 'Jumlah tanggungan harus berupa angka.' })
    .finite('Jumlah tanggungan tidak valid.')
    .int('Jumlah tanggungan harus bilangan bulat.')
    .min(0, 'Jumlah tanggungan tidak boleh negatif.'),
  kondisi_khusus: z
    .string()
    .trim()
    .max(500, 'Kondisi khusus maksimal 500 karakter.')
    .optional()
    .default(''),
})

export type BansosPendaftaranFormValues = z.input<typeof bansosPendaftaranSchema>

export function toBansosFormPayload(
  parsed: z.infer<typeof bansosPendaftaranSchema>,
): BansosFormPayload {
  return {
    alasan: parsed.alasan.trim(),
    penghasilan: parsed.penghasilan,
    tanggungan: parsed.tanggungan,
    kondisi_khusus: parsed.kondisi_khusus?.trim() ? parsed.kondisi_khusus.trim() : null,
  }
}

export function parseSyaratLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

export const programBansosSchema = z
  .object({
    nama: z
      .string()
      .trim()
      .min(3, 'Nama program minimal 3 karakter.')
      .max(150, 'Nama program maksimal 150 karakter.'),
    kategori: z.enum(['Sembako', 'Pendidikan', 'Kesehatan', 'Bencana/Darurat', 'Lainnya'], {
      errorMap: () => ({ message: 'Pilih kategori program yang valid.' }),
    }),
    deskripsi: z
      .string()
      .trim()
      .min(1, 'Deskripsi program wajib diisi.')
      .max(1000, 'Deskripsi program maksimal 1000 karakter.'),
    syaratText: z.string().default(''),
    kuota: z.coerce
      .number({ invalid_type_error: 'Kuota harus berupa angka.' })
      .finite('Kuota tidak valid.')
      .int('Kuota harus bilangan bulat.')
      .min(1, 'Kuota minimal 1 penerima.'),
    periode_mulai: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal mulai periode wajib diisi (YYYY-MM-DD).'),
    periode_selesai: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal selesai periode wajib diisi (YYYY-MM-DD).'),
  })
  .superRefine((val, ctx) => {
    if (
      /^\d{4}-\d{2}-\d{2}$/.test(val.periode_mulai) &&
      /^\d{4}-\d{2}-\d{2}$/.test(val.periode_selesai) &&
      val.periode_selesai < val.periode_mulai
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['periode_selesai'],
        message: 'Tanggal selesai tidak boleh sebelum tanggal mulai.',
      })
    }

    const syaratList = parseSyaratLines(val.syaratText)
    if (syaratList.length > 50) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['syaratText'],
        message: 'Syarat program maksimal 50 baris.',
      })
    }
    if (syaratList.some((item) => item.length > 200)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['syaratText'],
        message: 'Setiap baris syarat maksimal 200 karakter.',
      })
    }
  })

export type ProgramBansosFormValues = z.input<typeof programBansosSchema>

export function toProgramBansosPayload(
  parsed: z.infer<typeof programBansosSchema>,
): ProgramBansosPayload {
  return {
    nama: parsed.nama.trim(),
    kategori: parsed.kategori,
    deskripsi: parsed.deskripsi.trim(),
    syarat: parseSyaratLines(parsed.syaratText),
    kuota: parsed.kuota,
    periode_mulai: parsed.periode_mulai,
    periode_selesai: parsed.periode_selesai,
  }
}

export function createCatatPenyaluranSchema(today = todayWIB()) {
  return z.object({
    tanggal: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal penyaluran wajib diisi.')
      .refine((val) => val <= today, {
        message: 'Tanggal penyaluran tidak boleh di masa depan.',
      }),
    catatan: z
      .string()
      .trim()
      .max(500, 'Catatan penyaluran maksimal 500 karakter.')
      .optional()
      .default(''),
  })
}
