import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Alert, Button, Dialog, Field, Input, Select, Textarea } from '@/components/ui'
import { extractErrorMessage } from '@/lib/errors'
import { todayWIB } from '@/lib/format'
import { queryClient } from '@/lib/query'
import { kelolaProgramBansos } from '../queries'
import {
  BANSOS_KATEGORI_OPTIONS,
  programBansosSchema,
  toProgramBansosPayload,
  type ProgramBansosFormValues,
} from '../schema'
import type { ProgramBansosPublik } from '../types'

interface ProgramFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  program?: ProgramBansosPublik | null
  onSuccess?: () => void
}

export function ProgramFormDialog({
  open,
  onOpenChange,
  program,
  onSuccess,
}: ProgramFormDialogProps) {
  const isEdit = Boolean(program)
  const today = todayWIB()

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProgramBansosFormValues>({
    resolver: zodResolver(programBansosSchema),
    defaultValues: {
      nama: '',
      kategori: 'Sembako',
      deskripsi: '',
      syaratText: '',
      kuota: 10,
      periode_mulai: today,
      periode_selesai: today,
    },
  })

  const mutation = useMutation({
    mutationFn: (values: ProgramBansosFormValues) => {
      const parsed = programBansosSchema.parse(values)
      const payload = toProgramBansosPayload(parsed)
      return kelolaProgramBansos(isEdit ? 'ubah' : 'buat', program?.id ?? null, payload)
    },
    onSuccess: async () => {
      toast.success(
        isEdit ? 'Program bansos berhasil diperbarui.' : 'Program bansos baru berhasil dibuat.',
      )
      await queryClient.invalidateQueries({ queryKey: ['bansos'] })
      onSuccess?.()
      onOpenChange(false)
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err))
    },
  })

  const resetMutation = mutation.reset

  useEffect(() => {
    if (!open) return
    resetMutation()
    if (program) {
      reset({
        nama: program.nama,
        kategori: program.kategori,
        deskripsi: program.deskripsi,
        syaratText: program.syarat.join('\n'),
        kuota: program.kuota,
        periode_mulai: program.periode_mulai,
        periode_selesai: program.periode_selesai,
      })
    } else {
      reset({
        nama: '',
        kategori: 'Sembako',
        deskripsi: '',
        syaratText: '',
        kuota: 10,
        periode_mulai: today,
        periode_selesai: today,
      })
    }
  }, [open, program, reset, resetMutation, today])

  const submitError = mutation.isError ? extractErrorMessage(mutation.error) : ''

  const errorList = [
    errors.nama?.message,
    errors.kategori?.message,
    errors.deskripsi?.message,
    errors.kuota?.message,
    errors.periode_mulai?.message,
    errors.periode_selesai?.message,
    errors.syaratText?.message,
  ].filter((msg): msg is string => Boolean(msg))

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!mutation.isPending) onOpenChange(nextOpen)
      }}
      title={isEdit ? 'Ubah Program Bansos' : 'Buat Program Bansos Baru'}
      description={
        isEdit
          ? 'Perubahan data program hanya diperbolehkan selama belum ada pendaftar.'
          : 'Program baru dibuat dalam status ditutup; Anda dapat membukanya setelah siap.'
      }
      footer={
        <>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={mutation.isPending}
          >
            Batal
          </Button>
          <Button type="submit" form="program-bansos-form" loading={mutation.isPending}>
            {isEdit ? 'Simpan Perubahan' : 'Buat Program'}
          </Button>
        </>
      }
    >
      <form
        id="program-bansos-form"
        className="grid gap-4"
        onSubmit={handleSubmit((values) => {
          mutation.mutate(values)
        })}
        noValidate
      >
        <div aria-live="polite">
          {errorList.length > 0 && (
            <Alert tone="error" title="Periksa kembali data program">
              <ul className="mt-1 list-disc pl-5 text-sm">
                {errorList.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            </Alert>
          )}
          {submitError && <Alert tone="error">{submitError}</Alert>}
        </div>

        <Field label="Nama Program" htmlFor="program-nama" required error={errors.nama?.message}>
          <Input
            id="program-nama"
            maxLength={150}
            disabled={mutation.isPending}
            invalid={Boolean(errors.nama)}
            placeholder="Contoh: Bantuan Sembako Akhir Tahun"
            {...register('nama')}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Kategori"
            htmlFor="program-kategori"
            required
            error={errors.kategori?.message}
          >
            <Controller
              name="kategori"
              control={control}
              render={({ field }) => (
                <Select
                  id="program-kategori"
                  disabled={mutation.isPending}
                  invalid={Boolean(errors.kategori)}
                  options={BANSOS_KATEGORI_OPTIONS.map((k) => ({ value: k, label: k }))}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />
          </Field>

          <Field label="Kuota Penerima" htmlFor="program-kuota" required error={errors.kuota?.message}>
            <Input
              id="program-kuota"
              type="number"
              min={1}
              step={1}
              disabled={mutation.isPending}
              invalid={Boolean(errors.kuota)}
              {...register('kuota')}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Periode Mulai"
            htmlFor="program-mulai"
            required
            error={errors.periode_mulai?.message}
          >
            <Input
              id="program-mulai"
              type="date"
              disabled={mutation.isPending}
              invalid={Boolean(errors.periode_mulai)}
              {...register('periode_mulai')}
            />
          </Field>

          <Field
            label="Periode Selesai"
            htmlFor="program-selesai"
            required
            error={errors.periode_selesai?.message}
          >
            <Input
              id="program-selesai"
              type="date"
              disabled={mutation.isPending}
              invalid={Boolean(errors.periode_selesai)}
              {...register('periode_selesai')}
            />
          </Field>
        </div>

        <Field
          label="Deskripsi Program"
          htmlFor="program-deskripsi"
          required
          error={errors.deskripsi?.message}
        >
          <Controller
            name="deskripsi"
            control={control}
            render={({ field }) => (
              <Textarea
                id="program-deskripsi"
                rows={3}
                maxLength={1000}
                disabled={mutation.isPending}
                invalid={Boolean(errors.deskripsi)}
                placeholder="Jelaskan tujuan, sasaran, dan bentuk bantuan program…"
                value={field.value ?? ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
            )}
          />
        </Field>

        <Field
          label="Persyaratan (Satu syarat per baris)"
          htmlFor="program-syarat"
          error={errors.syaratText?.message}
          hint="Pisahkan setiap syarat dengan baris baru (Enter)"
        >
          <Controller
            name="syaratText"
            control={control}
            render={({ field }) => (
              <Textarea
                id="program-syarat"
                rows={3}
                disabled={mutation.isPending}
                invalid={Boolean(errors.syaratText)}
                placeholder={'Fotokopi KTP\nFotokopi Kartu Keluarga\nSurat pengantar RT'}
                value={field.value ?? ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
            )}
          />
        </Field>
      </form>
    </Dialog>
  )
}
