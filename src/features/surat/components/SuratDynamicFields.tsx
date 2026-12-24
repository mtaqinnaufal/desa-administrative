import { Alert, Card, Checkbox, Field, Input, Select, Textarea } from '@/components/ui'
import { AppIcon } from '@/components/icons'
import type { FieldSchemaItem } from '../types'
import type { SuratFormValues } from '../schema'

interface SuratDynamicFieldsProps {
  fields: FieldSchemaItem[]
  persyaratan: string[]
  values: SuratFormValues
  errors: Record<string, string>
  confirmed: boolean
  disabled?: boolean
  idPrefix?: string
  onChangeValue: (key: string, value: string) => void
  onChangeConfirmed: (checked: boolean) => void
}

export function SuratDynamicFields({
  fields,
  persyaratan,
  values,
  errors,
  confirmed,
  disabled,
  idPrefix = 'surat-field',
  onChangeValue,
  onChangeConfirmed,
}: SuratDynamicFieldsProps) {
  const errorEntries = Object.entries(errors)

  return (
    <div className="grid gap-5">
      {errorEntries.length > 0 && (
        <Alert tone="error" title="Periksa kembali isian formulir" role="alert" aria-live="assertive">
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {errorEntries.map(([key, msg]) => (
              <li key={key}>
                <a
                  href={`#${idPrefix}-${key}`}
                  className="underline hover:no-underline"
                  onClick={(e) => {
                    e.preventDefault()
                    document.getElementById(`${idPrefix}-${key}`)?.focus()
                  }}
                >
                  {msg}
                </a>
              </li>
            ))}
          </ul>
        </Alert>
      )}

      {persyaratan.length > 0 && (
        <Card className="bg-teal-50/50 p-5">
          <h3 className="text-sm font-bold text-slate-900">Persyaratan Dokumen</h3>
          <p className="mt-1 text-xs text-slate-600">
            Siapkan dokumen fisik/salinan berikut untuk ditunjukkan saat verifikasi bila diminta petugas.
          </p>
          <ul className="mt-3 grid gap-2 text-sm text-slate-800">
            {persyaratan.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <AppIcon name="check-circle" aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-teal-700" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-teal-200/70 pt-3">
            <Checkbox
              id={`${idPrefix}-konfirmasi_persyaratan`}
              checked={confirmed}
              disabled={disabled}
              error={errors.konfirmasi_persyaratan}
              onChange={(e) => onChangeConfirmed(e.target.checked)}
              label="Saya menyatakan seluruh persyaratan di atas tersedia dan data yang diisi benar."
            />
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => {
          const controlId = `${idPrefix}-${field.key}`
          const error = errors[field.key]
          const value = values[field.key] ?? ''
          const spanFull = field.type === 'textarea'

          return (
            <Field
              key={field.key}
              label={field.label}
              htmlFor={controlId}
              required={field.required}
              error={error}
              hint={
                field.key === 'nik_calon'
                  ? 'Masukkan 16 digit NIK sesuai KTP.'
                  : field.maxToday
                    ? 'Tidak boleh melebihi tanggal hari ini.'
                    : undefined
              }
              className={spanFull ? 'sm:col-span-2' : undefined}
            >
              {field.type === 'textarea' ? (
                <Textarea
                  id={controlId}
                  value={value}
                  disabled={disabled}
                  invalid={Boolean(error)}
                  maxLength={field.maxLength}
                  onChange={(e) => onChangeValue(field.key, e.target.value)}
                />
              ) : field.type === 'select' ? (
                <Select
                  id={controlId}
                  value={value}
                  disabled={disabled}
                  invalid={Boolean(error)}
                  placeholder={`Pilih ${field.label.toLowerCase()}…`}
                  options={(field.options ?? []).map((opt) => ({ value: opt, label: opt }))}
                  onChange={(e) => onChangeValue(field.key, e.target.value)}
                />
              ) : (
                <Input
                  id={controlId}
                  type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                  value={value}
                  disabled={disabled}
                  invalid={Boolean(error)}
                  min={field.min}
                  max={field.max}
                  maxLength={field.maxLength}
                  step={field.integer ? 1 : undefined}
                  inputMode={field.key === 'nik_calon' || field.type === 'number' ? 'numeric' : undefined}
                  onChange={(e) => onChangeValue(field.key, e.target.value)}
                />
              )}
            </Field>
          )
        })}
      </div>
    </div>
  )
}
