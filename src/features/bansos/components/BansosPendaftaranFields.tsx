import { Controller, type Control, type FieldErrors, type UseFormRegister, type UseFormWatch } from 'react-hook-form'
import { Alert, Field, Input, Textarea } from '@/components/ui'
import { formatRupiah } from '@/lib/format'
import type { BansosPendaftaranFormValues } from '../schema'

interface BansosPendaftaranFieldsProps {
  control: Control<BansosPendaftaranFormValues>
  register: UseFormRegister<BansosPendaftaranFormValues>
  errors: FieldErrors<BansosPendaftaranFormValues>
  watch: UseFormWatch<BansosPendaftaranFormValues>
  disabled?: boolean
}

export function BansosPendaftaranFields({
  control,
  register,
  errors,
  watch,
  disabled = false,
}: BansosPendaftaranFieldsProps) {
  const alasanValue = watch('alasan') ?? ''
  const penghasilanRaw = watch('penghasilan')
  const penghasilanNum = Number(penghasilanRaw)
  const errorMessages = [
    errors.alasan?.message,
    errors.penghasilan?.message,
    errors.tanggungan?.message,
    errors.kondisi_khusus?.message,
  ].filter((msg): msg is string => Boolean(msg))

  return (
    <div className="grid gap-4">
      <div aria-live="polite">
        {errorMessages.length > 0 && (
          <Alert tone="error" title="Periksa kembali isian formulir">
            <ul className="mt-1 list-disc pl-5 text-sm">
              {errorMessages.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </Alert>
        )}
      </div>

      <Field
        label="Alasan / Kebutuhan Bantuan"
        htmlFor="bansos-alasan"
        required
        error={errors.alasan?.message}
        hint={`${alasanValue.trim().length}/1000 karakter (minimal 20 karakter)`}
      >
        <Controller
          name="alasan"
          control={control}
          render={({ field }) => (
            <Textarea
              id="bansos-alasan"
              rows={4}
              maxLength={1000}
              disabled={disabled}
              invalid={Boolean(errors.alasan)}
              placeholder="Jelaskan kondisi dan alasan Anda membutuhkan program bantuan sosial ini…"
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Penghasilan Bulanan (Rp)"
          htmlFor="bansos-penghasilan"
          required
          error={errors.penghasilan?.message}
          hint={
            Number.isFinite(penghasilanNum) && penghasilanNum >= 0
              ? `Terbaca: ${formatRupiah(penghasilanNum)}`
              : 'Masukkan 0 jika tidak berpenghasilan'
          }
        >
          <Input
            id="bansos-penghasilan"
            type="number"
            min={0}
            step={1000}
            disabled={disabled}
            invalid={Boolean(errors.penghasilan)}
            placeholder="0"
            {...register('penghasilan')}
          />
        </Field>

        <Field
          label="Jumlah Tanggungan Keluarga"
          htmlFor="bansos-tanggungan"
          required
          error={errors.tanggungan?.message}
          hint="Jumlah anggota keluarga yang menjadi tanggungan"
        >
          <Input
            id="bansos-tanggungan"
            type="number"
            min={0}
            step={1}
            disabled={disabled}
            invalid={Boolean(errors.tanggungan)}
            placeholder="0"
            {...register('tanggungan')}
          />
        </Field>
      </div>

      <Field
        label="Kondisi Khusus (Opsional)"
        htmlFor="bansos-kondisi-khusus"
        error={errors.kondisi_khusus?.message}
        hint="Misalnya lansia sebatang kara, disabilitas, atau kepala keluarga sakit kronis"
      >
        <Controller
          name="kondisi_khusus"
          control={control}
          render={({ field }) => (
            <Textarea
              id="bansos-kondisi-khusus"
              rows={3}
              maxLength={500}
              disabled={disabled}
              invalid={Boolean(errors.kondisi_khusus)}
              placeholder="Tambahkan keterangan kondisi khusus bila ada…"
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      </Field>
    </div>
  )
}
