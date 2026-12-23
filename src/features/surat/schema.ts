import { formatAngka, formatTanggal, todayWIB } from '@/lib/format'
import type { Profile } from '@/types/domain'
import type { FieldSchema, FieldSchemaItem, PemohonEmbed } from './types'

export type SuratFormValues = Record<string, string>

export function parseFieldSchema(raw: unknown): FieldSchemaItem[] {
  if (!raw || typeof raw !== 'object') return []
  const fields = (raw as FieldSchema).fields
  return Array.isArray(fields) ? fields : []
}

export function buildDefaultValues(
  fields: FieldSchemaItem[],
  profile: Pick<Profile, 'alamat' | 'nama_lengkap' | 'nik'> | null | undefined,
  existingData?: Record<string, unknown> | null,
): SuratFormValues {
  const result: SuratFormValues = {}
  for (const field of fields) {
    const existing = existingData?.[field.key]
    if (existing !== undefined && existing !== null) {
      result[field.key] = String(existing)
      continue
    }
    if (field.defaultFromProfile && profile?.[field.defaultFromProfile]) {
      result[field.key] = String(profile[field.defaultFromProfile])
      continue
    }
    result[field.key] = ''
  }
  return result
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export function validateSuratForm(
  fields: FieldSchemaItem[],
  values: SuratFormValues,
  confirmed: boolean,
  today = todayWIB(),
): Record<string, string> {
  const errors: Record<string, string> = {}

  for (const field of fields) {
    const raw = values[field.key] ?? ''
    const trimmed = raw.trim()

    if (field.type === 'text' || field.type === 'textarea' || field.type === 'select') {
      if (field.required && trimmed.length === 0) {
        errors[field.key] = `${field.label} wajib diisi.`
        continue
      }
      if (trimmed.length > 0) {
        if (field.minLength !== undefined && trimmed.length < field.minLength) {
          errors[field.key] = `${field.label} minimal ${field.minLength} karakter.`
          continue
        }
        if (field.maxLength !== undefined && trimmed.length > field.maxLength) {
          errors[field.key] = `${field.label} maksimal ${field.maxLength} karakter.`
          continue
        }
        if (field.type === 'select' && field.options && !field.options.includes(trimmed)) {
          errors[field.key] = `Pilihan ${field.label} tidak valid.`
          continue
        }
        if (field.pattern) {
          const regex = new RegExp(field.pattern)
          if (!regex.test(trimmed)) {
            errors[field.key] =
              field.key === 'nik_calon'
                ? `${field.label} harus terdiri dari 16 digit angka.`
                : `Format ${field.label} tidak valid.`
            continue
          }
        }
      }
    } else if (field.type === 'number') {
      if (trimmed.length === 0) {
        if (field.required) {
          errors[field.key] = `${field.label} wajib diisi.`
        }
        continue
      }
      if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
        errors[field.key] = `${field.label} harus berupa angka.`
        continue
      }
      const num = Number(trimmed)
      if (!Number.isFinite(num)) {
        errors[field.key] = `${field.label} harus berupa angka.`
        continue
      }
      if (field.integer && !Number.isInteger(num)) {
        errors[field.key] = `${field.label} harus berupa bilangan bulat.`
        continue
      }
      if (field.min !== undefined && num < field.min) {
        errors[field.key] = `${field.label} minimal ${field.min}.`
        continue
      }
      if (field.max !== undefined && num > field.max) {
        errors[field.key] = `${field.label} maksimal ${field.max}.`
        continue
      }
    } else if (field.type === 'date') {
      if (trimmed.length === 0) {
        if (field.required) {
          errors[field.key] = `${field.label} wajib diisi.`
        }
        continue
      }
      if (!isValidIsoDate(trimmed)) {
        errors[field.key] = `Tanggal ${field.label} tidak valid.`
        continue
      }
      if (field.maxToday && trimmed > today) {
        errors[field.key] = `${field.label} tidak boleh di masa depan.`
        continue
      }
    }
  }

  if (!confirmed) {
    errors.konfirmasi_persyaratan = 'Centang konfirmasi ketersediaan persyaratan terlebih dahulu.'
  }

  return errors
}

export function serializeSuratPayload(
  fields: FieldSchemaItem[],
  values: SuratFormValues,
  confirmed: boolean,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    konfirmasi_persyaratan: confirmed,
  }
  for (const field of fields) {
    const raw = (values[field.key] ?? '').trim()
    if (field.type === 'number') {
      payload[field.key] = raw === '' ? null : Number(raw)
    } else {
      payload[field.key] = raw
    }
  }
  return payload
}

export function formatFieldValue(field: FieldSchemaItem, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (field.type === 'date') return formatTanggal(String(value))
  if (field.type === 'number') {
    const num = Number(value)
    if (!Number.isFinite(num)) return String(value)
    if (field.key.includes('penghasilan')) return `Rp${formatAngka(num)}`
    return formatAngka(num)
  }
  return String(value)
}

export function buildVerifikasiUrl(kodeVerifikasi: string): string {
  const rawBase = import.meta.env.VITE_PUBLIC_BASE_URL?.trim() || window.location.origin
  const base = rawBase.replace(/\/+$/, '')
  return `${base}/verifikasi/${encodeURIComponent(kodeVerifikasi)}`
}

export function renderTemplateBody(
  templateBody: string,
  pemohon: Pick<PemohonEmbed, 'nama_lengkap' | 'nik' | 'alamat'> | null | undefined,
  fields: FieldSchemaItem[],
  data: Record<string, unknown>,
): string {
  const fieldMap = new Map(fields.map((f) => [f.key, f]))
  return templateBody.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    if (key === 'nama_lengkap') return pemohon?.nama_lengkap ?? '—'
    if (key === 'nik') return pemohon?.nik ?? '—'
    if (key === 'alamat') return pemohon?.alamat ?? '—'
    const val = data[key]
    if (val === null || val === undefined || val === '') return '—'
    const field = fieldMap.get(key)
    if (field?.type === 'date') return formatTanggal(String(val))
    if (field?.type === 'number') {
      const num = Number(val)
      return Number.isFinite(num) ? formatAngka(num) : String(val)
    }
    return String(val)
  })
}
