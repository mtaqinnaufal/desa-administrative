import { useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, Card, Skeleton } from '@/components/ui'
import { ErrorState, PageHeader } from '@/components/workflow'
import { useAuth } from '@/lib/auth'
import { extractErrorMessage } from '@/lib/errors'
import { queryClient } from '@/lib/query'
import type { SuratKode } from '@/types/domain'
import { PemohonReadonlyCard } from '../components/PemohonReadonlyCard'
import { SuratDynamicFields } from '../components/SuratDynamicFields'
import { ajukanSurat, fetchJenisSuratList } from '../queries'
import {
  buildDefaultValues,
  parseFieldSchema,
  serializeSuratPayload,
  validateSuratForm,
  type SuratFormValues,
} from '../schema'

export function SuratBaruPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()

  const jenisQuery = useQuery({
    queryKey: ['jenis_surat'],
    queryFn: fetchJenisSuratList,
  })

  const [selectedKode, setSelectedKode] = useState<SuratKode | null>(null)
  const [valuesByKode, setValuesByKode] = useState<Partial<Record<SuratKode, SuratFormValues>>>({})
  const [confirmedByKode, setConfirmedByKode] = useState<Partial<Record<SuratKode, boolean>>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})

  const jenisList = useMemo(() => jenisQuery.data ?? [], [jenisQuery.data])
  const activeJenis = useMemo(
    () => jenisList.find((j) => j.kode === selectedKode) ?? jenisList[0] ?? null,
    [jenisList, selectedKode],
  )
  const fields = useMemo(
    () => parseFieldSchema(activeJenis?.field_schema),
    [activeJenis?.field_schema],
  )
  const values = useMemo(() => {
    if (!activeJenis) return {}
    return valuesByKode[activeJenis.kode] ?? buildDefaultValues(fields, profile)
  }, [activeJenis, valuesByKode, fields, profile])
  const confirmed = activeJenis ? Boolean(confirmedByKode[activeJenis.kode]) : false

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!activeJenis) throw new Error('Jenis surat belum dipilih.')
      const payload = serializeSuratPayload(fields, values, confirmed)
      return ajukanSurat(activeJenis.kode, payload)
    },
    onSuccess: async (res) => {
      toast.success(`Permohonan surat terkirim (${res.kode_resi}).`)
      await queryClient.invalidateQueries({ queryKey: ['surat'] })
      navigate(`/app/surat/${res.id}`, { replace: true })
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err))
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeJenis || submitMutation.isPending) return

    const nextErrors = validateSuratForm(fields, values, confirmed)
    setErrors(nextErrors)
    const firstKey = Object.keys(nextErrors)[0]
    if (firstKey) {
      requestAnimationFrame(() => {
        document.getElementById(`surat-baru-${firstKey}`)?.focus()
      })
      return
    }

    submitMutation.mutate()
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Ajukan Surat Keterangan"
        description="Pilih jenis surat, pastikan persyaratan tersedia, lalu lengkapi isian yang dibutuhkan."
        backTo="/app/surat"
      />

      {jenisQuery.isLoading ? (
        <div className="grid gap-4">
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : jenisQuery.isError ? (
        <ErrorState
          message={extractErrorMessage(jenisQuery.error)}
          onRetry={() => void jenisQuery.refetch()}
        />
      ) : !activeJenis ? (
        <ErrorState message="Master jenis surat belum tersedia." />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="grid gap-6">
          <Card className="p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-950">1. Pilih Jenis Surat</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {jenisList.map((jenis) => {
                const active = jenis.kode === activeJenis.kode
                return (
                  <button
                    key={jenis.kode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedKode(jenis.kode)
                      setErrors({})
                    }}
                    className={`min-h-11 rounded-xl border p-4 text-left transition-colors ${
                      active
                        ? 'border-teal-700 bg-teal-50/70 ring-2 ring-teal-700/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                      {jenis.kode}
                    </span>
                    <p className="mt-2 font-bold text-slate-950">{jenis.nama}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{jenis.deskripsi}</p>
                  </button>
                )
              })}
            </div>
          </Card>

          <PemohonReadonlyCard
            title="2. Data Pemohon"
            pemohon={
              profile
                ? {
                    nama_lengkap: profile.nama_lengkap,
                    nik: profile.nik,
                    alamat: profile.alamat,
                    no_hp: profile.no_hp,
                    rt: profile.rt ?? null,
                    rw: profile.rw ?? null,
                  }
                : null
            }
          />

          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-base font-bold text-slate-950">
              3. Persyaratan &amp; Isian {activeJenis.nama}
            </h2>
            <SuratDynamicFields
              idPrefix="surat-baru"
              fields={fields}
              persyaratan={activeJenis.persyaratan}
              values={values}
              errors={errors}
              confirmed={confirmed}
              disabled={submitMutation.isPending}
              onChangeValue={(key, val) => {
                setValuesByKode((prev) => ({
                  ...prev,
                  [activeJenis.kode]: {
                    ...(prev[activeJenis.kode] ?? buildDefaultValues(fields, profile)),
                    [key]: val,
                  },
                }))
                if (errors[key]) {
                  setErrors((prev) => {
                    const copy = { ...prev }
                    delete copy[key]
                    return copy
                  })
                }
              }}
              onChangeConfirmed={(checked) => {
                setConfirmedByKode((prev) => ({ ...prev, [activeJenis.kode]: checked }))
                if (errors.konfirmasi_persyaratan) {
                  setErrors((prev) => {
                    const copy = { ...prev }
                    delete copy.konfirmasi_persyaratan
                    return copy
                  })
                }
              }}
            />
            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-5">
              <Button
                type="button"
                variant="outline"
                disabled={submitMutation.isPending}
                onClick={() => navigate('/app/surat')}
              >
                Batal
              </Button>
              <Button type="submit" loading={submitMutation.isPending}>
                Kirim Permohonan
              </Button>
            </div>
          </Card>
        </form>
      )}
    </div>
  )
}
