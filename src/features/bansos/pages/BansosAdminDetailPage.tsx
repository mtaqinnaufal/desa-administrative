import { useMemo, useState } from 'react'
import { AppIcon } from '@/components/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Alert, Badge, Button, Card, Field, Input, Skeleton, Textarea } from '@/components/ui'
import {
  ApprovalPanel,
  ErrorState,
  PageHeader,
  SlaBadge,
  StatusBadge,
  Timeline,
  type TimelineItem,
} from '@/components/workflow'
import { useAuth } from '@/lib/auth'
import { extractErrorMessage } from '@/lib/errors'
import { formatAngka, formatTanggal, formatTanggalJam, todayWIB } from '@/lib/format'
import { queryClient } from '@/lib/query'
import { BansosDataDisplay } from '../components/BansosDataDisplay'
import { PemohonInfoCard } from '../components/PemohonInfoCard'
import {
  catatPenyaluranBansos,
  fetchBansosAuditLog,
  fetchBansosDetail,
  fetchProgramBansosPublik,
} from '../queries'
import { createCatatPenyaluranSchema } from '../schema'

interface CatatPenyaluranFormValues {
  tanggal: string
  catatan?: string
}

export function BansosAdminDetailPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const today = todayWIB()
  const [penyaluranError, setPenyaluranError] = useState('')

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

  const programPublikQuery = useQuery({
    queryKey: ['bansos', 'program-publik'],
    queryFn: fetchProgramBansosPublik,
    enabled: profile?.role === 'admin_pusat',
  })

  const item = detailQuery.data
  const programKuota = useMemo(() => {
    if (!item || !programPublikQuery.data) return null
    return programPublikQuery.data.find((p) => p.id === item.program_id) ?? null
  }, [item, programPublikQuery.data])

  const backTo =
    profile?.role === 'admin_pusat' && item
      ? `/pusat/bansos/${item.program_id}`
      : profile?.role === 'admin_pusat'
        ? '/pusat/antrean'
        : '/admin/antrean'

  const penyaluranSchema = useMemo(() => createCatatPenyaluranSchema(today), [today])

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CatatPenyaluranFormValues>({
    resolver: zodResolver(penyaluranSchema),
    defaultValues: {
      tanggal: today,
      catatan: '',
    },
  })

  const penyaluranMutation = useMutation({
    mutationFn: (values: CatatPenyaluranFormValues) =>
      catatPenyaluranBansos(id, values.tanggal, values.catatan),
    onSuccess: async () => {
      toast.success('Penyaluran bansos berhasil dicatat.')
      setPenyaluranError('')
      await queryClient.invalidateQueries({ queryKey: ['bansos'] })
      await detailQuery.refetch()
      await auditQuery.refetch()
    },
    onError: (err) => {
      const msg = extractErrorMessage(err)
      setPenyaluranError(msg)
      toast.error(msg)
    },
  })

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
        title={item?.bansos_program?.nama ?? 'Verifikasi Pendaftaran Bansos'}
        description={item ? `Kode Resi: ${item.kode_resi}` : undefined}
        backTo={backTo}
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
          message="Data pendaftaran bansos tidak ditemukan atau berada di luar wilayah tugas Anda."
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
              <ApprovalPanel
                jenis="bansos"
                id={item.id}
                status={item.status}
                onSuccess={() => {
                  void detailQuery.refetch()
                  void auditQuery.refetch()
                  void programPublikQuery.refetch()
                }}
              />
            </div>

            {profile?.role === 'admin_pusat' &&
              item.status === 'menunggu_pusat' &&
              programKuota && (
                <div className="mt-4">
                  <Alert
                    tone={programKuota.sisa > 0 ? 'info' : 'warning'}
                    title={
                      programKuota.sisa > 0
                        ? `Sisa kuota program: ${formatAngka(programKuota.sisa)} dari ${formatAngka(programKuota.kuota)} penerima`
                        : 'Kuota program sudah terpenuhi'
                    }
                  >
                    <p className="mt-0.5 text-sm">
                      Terisi saat ini: {formatAngka(programKuota.terisi)} /{' '}
                      {formatAngka(programKuota.kuota)} penerima.
                      {programKuota.sisa <= 0 &&
                        ' Persetujuan akan ditolak sistem; Anda dapat memilih Minta Revisi atau Tolak.'}
                    </p>
                  </Alert>
                </div>
              )}
          </Card>

          {profile?.role === 'admin_pusat' && item.status === 'disetujui' && (
            <Card className="border-teal-200 bg-teal-50/30 p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">Catat Penyaluran Bantuan</h2>
              <p className="mt-1 text-sm text-slate-600">
                Catat tanggal penyerahan bantuan setelah penerima menerima bantuan secara langsung.
              </p>
              <form
                className="mt-4 grid gap-4"
                onSubmit={handleSubmit((values) => {
                  setPenyaluranError('')
                  penyaluranMutation.mutate(values)
                })}
                noValidate
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Tanggal Penyaluran"
                    htmlFor="penyaluran-tanggal"
                    required
                    error={errors.tanggal?.message}
                    hint="Tidak boleh melebihi tanggal hari ini (WIB)"
                  >
                    <Input
                      id="penyaluran-tanggal"
                      type="date"
                      max={today}
                      disabled={penyaluranMutation.isPending}
                      invalid={Boolean(errors.tanggal)}
                      {...register('tanggal')}
                    />
                  </Field>
                </div>
                <Field
                  label="Catatan Penyaluran (Opsional)"
                  htmlFor="penyaluran-catatan"
                  error={errors.catatan?.message}
                >
                  <Controller
                    name="catatan"
                    control={control}
                    render={({ field }) => (
                      <Textarea
                        id="penyaluran-catatan"
                        rows={3}
                        maxLength={500}
                        disabled={penyaluranMutation.isPending}
                        invalid={Boolean(errors.catatan)}
                        placeholder="Contoh: Diserahkan langsung di balai desa kepada pemohon."
                        value={field.value ?? ''}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                      />
                    )}
                  />
                </Field>
                <div aria-live="polite">
                  {penyaluranError && <Alert tone="error">{penyaluranError}</Alert>}
                </div>
                <div className="flex justify-end">
                  <Button type="submit" loading={penyaluranMutation.isPending}>
                    Simpan Penyaluran
                  </Button>
                </div>
              </form>
            </Card>
          )}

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

          {item.bansos_program && (
            <Card className="p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="neutral">{item.bansos_program.kategori}</Badge>
                    <Badge tone={item.bansos_program.dibuka ? 'green' : 'amber'}>
                      {item.bansos_program.dibuka ? 'Program Dibuka' : 'Program Ditutup'}
                    </Badge>
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    {item.bansos_program.nama}
                  </h2>
                  <p className="text-xs text-slate-600">
                    Periode: {formatTanggal(item.bansos_program.periode_mulai)} –{' '}
                    {formatTanggal(item.bansos_program.periode_selesai)} · Kuota:{' '}
                    {formatAngka(item.bansos_program.kuota)} penerima
                  </p>
                </div>
                {profile?.role === 'admin_pusat' && (
                  <Link to={`/pusat/bansos/${item.program_id}`}>
                    <Button variant="outline" size="sm">
                      <AppIcon name="users" className="h-4 w-4" aria-hidden="true" />
                      Daftar Pendaftar Program
                    </Button>
                  </Link>
                )}
              </div>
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
        </>
      )}
    </div>
  )
}
