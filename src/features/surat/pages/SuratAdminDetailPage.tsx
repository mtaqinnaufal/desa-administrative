import { useMemo } from 'react'
import { AppIcon } from '@/components/icons'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { Button, Card, Skeleton } from '@/components/ui'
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
import { formatTanggal, formatTanggalJam } from '@/lib/format'
import { PemohonReadonlyCard } from '../components/PemohonReadonlyCard'
import { SuratDataDisplay } from '../components/SuratDataDisplay'
import { SuratQrCode } from '../components/SuratQrCode'
import { fetchSuratAuditLog, fetchSuratDetail } from '../queries'

export function SuratAdminDetailPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()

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
  const backTo = profile?.role === 'admin_pusat' ? '/pusat/surat' : '/admin/antrean'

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
        title={surat?.jenis_surat?.nama ?? 'Verifikasi Permohonan Surat'}
        description={surat ? `Kode Resi: ${surat.kode_resi}` : undefined}
        backTo={backTo}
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
          message="Data surat tidak ditemukan atau berada di luar wilayah tugas Anda."
        />
      ) : (
        <>
          <Card className="p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={surat.status} jenis="surat" />
                <SlaBadge status={surat.status} stageEnteredAt={surat.stage_entered_at} />
                <span className="text-sm text-slate-600">
                  Diajukan {formatTanggalJam(surat.submitted_at)}
                </span>
              </div>
              <ApprovalPanel
                jenis="surat"
                id={surat.id}
                status={surat.status}
                onSuccess={() => {
                  void detailQuery.refetch()
                  void auditQuery.refetch()
                }}
              />
            </div>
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
                        Cetak Surat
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
                  <SuratQrCode kodeVerifikasi={surat.kode_verifikasi} size={104} />
                </div>
              </div>
            </Card>
          )}

          <PemohonReadonlyCard pemohon={surat.pemohon} />
          <SuratDataDisplay jenisSurat={surat.jenis_surat} data={surat.data} />

          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-base font-bold text-slate-950">Linimasa &amp; Audit Trail</h2>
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
        </>
      )}
    </div>
  )
}
