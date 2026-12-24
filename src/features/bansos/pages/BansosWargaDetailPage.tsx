import { useEffect, useMemo, useState } from 'react'
import { AppIcon } from '@/components/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useParams } from 'react-router-dom'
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
import { BansosDataDisplay } from '../components/BansosDataDisplay'
import { BansosPendaftaranFields } from '../components/BansosPendaftaranFields'
import { PemohonInfoCard } from '../components/PemohonInfoCard'
import {
  batalkanBansos,
  fetchBansosAuditLog,
  fetchBansosDetail,
  kirimRevisiBansos,
} from '../queries'
import {
  bansosPendaftaranSchema,
  toBansosFormPayload,
  type BansosPendaftaranFormValues,
} from '../schema'

export function BansosWargaDetailPage() {
  const { id = '' } = useParams()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const detailQuery = useQuery({
    queryKey: ['bansos', 'detail', id],
    queryFn: () => fetchBansosDetail(id),
    enabled: Boolean(id),
  })

  const auditQuery = useQuery({
    queryKey: ['bansos', 'audit', id],
    queryFn: () => fetchBansosAuditLog(id),
    enabled: Boolean(id),
  })

  const item = detailQuery.data

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<BansosPendaftaranFormValues>({
    resolver: zodResolver(bansosPendaftaranSchema),
    defaultValues: {
      alasan: '',
      penghasilan: 0,
      tanggungan: 0,
      kondisi_khusus: '',
    },
  })

  useEffect(() => {
    if (!item) return
    reset({
      alasan: item.alasan,
      penghasilan: Number(item.penghasilan ?? 0),
      tanggungan: Number(item.tanggungan ?? 0),
      kondisi_khusus: item.kondisi_khusus ?? '',
    })
  }, [item, reset])

  const revisiMutation = useMutation({
    mutationFn: (values: BansosPendaftaranFormValues) => {
      const parsed = bansosPendaftaranSchema.parse(values)
      return kirimRevisiBansos(id, toBansosFormPayload(parsed))
    },
    onSuccess: async () => {
      toast.success('Revisi pendaftaran bansos berhasil dikirim.')
      setSubmitError('')
      await queryClient.invalidateQueries({ queryKey: ['bansos'] })
    },
    onError: (err) => {
      const msg = extractErrorMessage(err)
      setSubmitError(msg)
      toast.error(msg)
    },
  })

  const cancelMutation = useMutation({
    mutationFn: () => batalkanBansos(id),
    onSuccess: async () => {
      toast.success('Pendaftaran bansos dibatalkan.')
      setCancelOpen(false)
      await queryClient.invalidateQueries({ queryKey: ['bansos'] })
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

  return (
    <div className="grid gap-6">
      <PageHeader
        title={item?.bansos_program?.nama ?? 'Detail Pendaftaran Bansos'}
        description={item ? `Kode Resi: ${item.kode_resi}` : undefined}
        backTo="/app/bansos"
      />

      {detailQuery.isLoading ? (
        <div className="grid gap-4">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-52 w-full rounded-2xl" />
        </div>
      ) : detailQuery.isError ? (
        <ErrorState
          message={extractErrorMessage(detailQuery.error)}
          onRetry={() => void detailQuery.refetch()}
        />
      ) : !item ? (
        <ErrorState
          title="Pendaftaran tidak ditemukan"
          message="Data pendaftaran bansos tidak ditemukan atau Anda tidak memiliki akses."
        />
      ) : (
        <>
          <Card className="p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={item.status} jenis="bansos" />
                <SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} />
                <span className="text-sm text-slate-600">
                  Diajukan {formatTanggalJam(item.submitted_at)}
                </span>
              </div>
              {bisaBatalWarga(item.status) && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setCancelOpen(true)}
                  disabled={cancelMutation.isPending}
                >
                  Batalkan Pendaftaran
                </Button>
              )}
            </div>
          </Card>

          {item.status === 'tersalurkan' && (
            <Card className="border-teal-200 bg-teal-50/40 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <AppIcon name="check-circle" className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
                    Bantuan Tersalurkan
                  </p>
                  <p className="text-sm font-semibold text-slate-900">
                    Tanggal penyaluran:{' '}
                    {item.tanggal_penyaluran ? formatTanggal(item.tanggal_penyaluran) : '—'}
                  </p>
                  {item.catatan_penyaluran && (
                    <p className="text-sm text-slate-700">Catatan: {item.catatan_penyaluran}</p>
                  )}
                </div>
              </div>
            </Card>
          )}

          {bisaRevisiWarga(item.status) && (
            <Card className="border-blue-200 p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">Perbaiki & Kirim Revisi</h2>
              {latestRevisiNote && (
                <Alert
                  tone="info"
                  className="mt-3"
                  title={`Catatan revisi dari ${
                    latestRevisiNote.tahap ? TAHAP_LABEL[latestRevisiNote.tahap] : 'Admin'
                  }`}
                >
                  {latestRevisiNote.catatan}
                </Alert>
              )}
              <form
                className="mt-4 grid gap-5"
                onSubmit={handleSubmit((values) => {
                  setSubmitError('')
                  revisiMutation.mutate(values)
                })}
                noValidate
              >
                <BansosPendaftaranFields
                  control={control}
                  register={register}
                  errors={errors}
                  watch={watch}
                  disabled={revisiMutation.isPending}
                />
                <div aria-live="polite">
                  {submitError && <Alert tone="error">{submitError}</Alert>}
                </div>
                <div className="flex justify-end">
                  <Button type="submit" loading={revisiMutation.isPending}>
                    Kirim Revisi
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <BansosDataDisplay pendaftaran={item} />
          <PemohonInfoCard pemohon={item.pemohon} />

          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-base font-bold text-slate-900">Linimasa Pendaftaran</h2>
            {auditQuery.isLoading ? (
              <Skeleton className="h-32 w-full rounded-xl" />
            ) : auditQuery.isError ? (
              <ErrorState
                message={extractErrorMessage(auditQuery.error)}
                onRetry={() => void auditQuery.refetch()}
              />
            ) : (
              <Timeline items={timelineItems} />
            )}
          </Card>

          <ConfirmDialog
            open={cancelOpen}
            onOpenChange={setCancelOpen}
            title="Batalkan Pendaftaran Bansos?"
            description="Pendaftaran yang dibatalkan tidak dapat diajukan kembali dengan nomor resi yang sama."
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
