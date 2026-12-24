import { useMemo, useState } from 'react'
import { AppIcon } from '@/components/icons'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Alert, Button, Card, ConfirmDialog, Skeleton } from '@/components/ui'
import {
  ErrorState,
  PageHeader,
  SlaBadge,
  StatusBadge,
  Timeline,
  type TimelineItem,
} from '@/components/workflow'
import { extractErrorMessage } from '@/lib/errors'
import { formatTanggal, formatTanggalJam } from '@/lib/format'
import { queryClient } from '@/lib/query'
import { bisaBatalWarga, bisaRevisiWarga, TAHAP_LABEL } from '@/lib/status'
import { PemohonReadonlyCard } from '../components/PemohonReadonlyCard'
import { SuratDataDisplay } from '../components/SuratDataDisplay'
import { SuratDynamicFields } from '../components/SuratDynamicFields'
import { SuratQrCode } from '../components/SuratQrCode'
import { batalkanSurat, fetchSuratAuditLog, fetchSuratDetail, kirimRevisiSurat } from '../queries'
import {
  buildDefaultValues,
  parseFieldSchema,
  serializeSuratPayload,
  validateSuratForm,
  type SuratFormValues,
} from '../schema'

export function SuratDetailPage() {
  const { id = '' } = useParams()

  const detailQuery = useQuery({
    queryKey: ['surat', 'detail', id],
    queryFn: () => fetchSuratDetail(id),
    enabled: Boolean(id),
  })

  const auditQuery = useQuery({
    queryKey: ['surat', 'audit', id],
    queryFn: () => fetchSuratAuditLog(id),
    enabled: Boolean(id),
  })

  const surat = detailQuery.data
  const fields = useMemo(
    () => parseFieldSchema(surat?.jenis_surat?.field_schema),
    [surat?.jenis_surat?.field_schema],
  )

  const [draftValues, setDraftValues] = useState<SuratFormValues | null>(null)
  const [draftConfirmed, setDraftConfirmed] = useState<boolean | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [cancelOpen, setCancelOpen] = useState(false)

  const baseValues = useMemo(
    () => buildDefaultValues(fields, surat?.pemohon, surat?.data),
    [fields, surat?.pemohon, surat?.data],
  )
  const values = draftValues ?? baseValues
  const confirmed = draftConfirmed ?? Boolean(surat?.data?.konfirmasi_persyaratan)

  const revisiMutation = useMutation({
    mutationFn: () => kirimRevisiSurat(id, serializeSuratPayload(fields, values, confirmed)),
    onSuccess: async () => {
      toast.success('Revisi surat berhasil dikirim.')
      setDraftValues(null)
      setDraftConfirmed(null)
      setErrors({})
      await queryClient.invalidateQueries({ queryKey: ['surat'] })
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err))
    },
  })

  const cancelMutation = useMutation({
    mutationFn: () => batalkanSurat(id),
    onSuccess: async () => {
      toast.success('Permohonan surat dibatalkan.')
      setCancelOpen(false)
      await queryClient.invalidateQueries({ queryKey: ['surat'] })
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err))
    },
  })

  const latestRevisiNote = useMemo(() => {
    const logs = auditQuery.data ?? []
    for (let i = logs.length - 1; i >= 0; i -= 1) {
      if (logs[i].aksi === 'minta_revisi' && logs[i].catatan) {
        return logs[i]
      }
    }
    return null
  }, [auditQuery.data])

  const timelineItems: TimelineItem[] = useMemo(
    () =>
      (auditQuery.data ?? []).map((log) => ({
        key: log.id,
        waktu: log.created_at,
        aksi: log.aksi,
        tahap: log.tahap,
        aktor: log.actor_nama,
        actorPeran: log.actor_peran,
        catatan: log.catatan,
      })),
    [auditQuery.data],
  )

  const handleSubmitRevisi = (e: React.FormEvent) => {
    e.preventDefault()
    if (!surat || revisiMutation.isPending) return
    const nextErrors = validateSuratForm(fields, values, confirmed)
    setErrors(nextErrors)
    const firstKey = Object.keys(nextErrors)[0]
    if (firstKey) {
      requestAnimationFrame(() => {
        document.getElementById(`surat-revisi-${firstKey}`)?.focus()
      })
      return
    }
    revisiMutation.mutate()
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title={surat?.jenis_surat?.nama ?? 'Detail Permohonan Surat'}
        description={surat ? `Kode Resi: ${surat.kode_resi}` : undefined}
        backTo="/app/surat"
        actions={
          surat && bisaBatalWarga(surat.status) ? (
            <Button variant="danger" onClick={() => setCancelOpen(true)}>
              Batalkan Pengajuan
            </Button>
          ) : undefined
        }
      />

      {detailQuery.isLoading ? (
        <div className="grid gap-4">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      ) : detailQuery.isError ? (
        <ErrorState
          message={extractErrorMessage(detailQuery.error)}
          onRetry={() => void detailQuery.refetch()}
        />
      ) : !surat ? (
        <ErrorState
          title="Pengajuan tidak ditemukan"
          message="Data surat tidak ditemukan atau Anda tidak memiliki akses."
        />
      ) : (
        <>
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={surat.status} jenis="surat" />
              <SlaBadge status={surat.status} stageEnteredAt={surat.stage_entered_at} />
              <span className="text-sm text-slate-600">
                Diajukan {formatTanggalJam(surat.submitted_at)}
              </span>
            </div>
            {surat.status === 'revisi' && (
              <Alert tone="info" title="Menunggu perbaikan warga" className="mt-4">
                <p>
                  {latestRevisiNote
                    ? `Catatan dari ${latestRevisiNote.tahap ? TAHAP_LABEL[latestRevisiNote.tahap] : 'Petugas'}: "${latestRevisiNote.catatan}"`
                    : 'Silakan perbarui data di bawah sesuai arahan petugas.'}
                </p>
                {surat.return_stage && (
                  <p className="mt-1 text-xs">
                    Setelah dikirim, pengajuan kembali ke tahap {TAHAP_LABEL[surat.return_stage]}.
                  </p>
                )}
              </Alert>
            )}
          </Card>

          {surat.status === 'disetujui' && surat.nomor_surat && surat.kode_verifikasi && (
            <Card className="border-teal-200 bg-teal-50/40 p-5 sm:p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
                    Surat Resmi Terbit
                  </p>
                  <h2 className="text-lg font-bold text-slate-950">{surat.nomor_surat}</h2>
                  <p className="text-sm text-slate-700">
                    Tanggal terbit:{' '}
                    {surat.tanggal_terbit ? formatTanggal(surat.tanggal_terbit) : '—'} · Kode
                    verifikasi:{' '}
                    <span className="font-mono font-bold text-slate-950">
                      {surat.kode_verifikasi}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Link to={`/app/surat/${surat.id}/cetak`}>
                      <Button>
                        <AppIcon name="printer" aria-hidden="true" className="size-4" />
                        Cetak / Simpan PDF
                      </Button>
                    </Link>
                    <Link to={`/verifikasi/${surat.kode_verifikasi}`}>
                      <Button variant="outline">
                        <AppIcon name="external-link" aria-hidden="true" className="size-4" />
                        Halaman Verifikasi
                      </Button>
                    </Link>
                  </div>
                </div>
                <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-3">
                  <SuratQrCode kodeVerifikasi={surat.kode_verifikasi} size={108} />
                </div>
              </div>
            </Card>
          )}

          {bisaRevisiWarga(surat.status) && surat.jenis_surat && (
            <Card className="p-5 sm:p-6">
              <h2 className="mb-4 text-base font-bold text-slate-950">Form Kirim Revisi</h2>
              <form onSubmit={handleSubmitRevisi} noValidate className="grid gap-5">
                <SuratDynamicFields
                  idPrefix="surat-revisi"
                  fields={fields}
                  persyaratan={surat.jenis_surat.persyaratan}
                  values={values}
                  errors={errors}
                  confirmed={confirmed}
                  disabled={revisiMutation.isPending}
                  onChangeValue={(key, val) => {
                    setDraftValues((prev) => ({ ...(prev ?? baseValues), [key]: val }))
                    if (errors[key]) {
                      setErrors((prev) => {
                        const copy = { ...prev }
                        delete copy[key]
                        return copy
                      })
                    }
                  }}
                  onChangeConfirmed={(checked) => {
                    setDraftConfirmed(checked)
                    if (errors.konfirmasi_persyaratan) {
                      setErrors((prev) => {
                        const copy = { ...prev }
                        delete copy.konfirmasi_persyaratan
                        return copy
                      })
                    }
                  }}
                />
                <div className="flex justify-end">
                  <Button type="submit" loading={revisiMutation.isPending}>
                    Kirim Revisi
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <PemohonReadonlyCard pemohon={surat.pemohon} />
          <SuratDataDisplay jenisSurat={surat.jenis_surat} data={surat.data} />

          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-base font-bold text-slate-950">Linimasa &amp; Riwayat</h2>
            {auditQuery.isLoading ? (
              <Skeleton className="h-32 w-full rounded-xl" />
            ) : auditQuery.isError ? (
              <ErrorState
                message={extractErrorMessage(auditQuery.error)}
                onRetry={() => void auditQuery.refetch()}
              />
            ) : (
              <Timeline items={timelineItems} showActor showNotes />
            )}
          </Card>

          <ConfirmDialog
            open={cancelOpen}
            onOpenChange={setCancelOpen}
            title="Batalkan permohonan surat?"
            description="Permohonan yang dibatalkan tidak dapat dilanjutkan lagi."
            confirmLabel="Ya, Batalkan"
            variant="danger"
            loading={cancelMutation.isPending}
            onConfirm={() => cancelMutation.mutate()}
          />
        </>
      )}
    </div>
  )
}
