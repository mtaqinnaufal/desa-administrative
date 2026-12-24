import { useQuery } from '@tanstack/react-query'
import { AppIcon } from '@/components/icons'
import { Link } from 'react-router-dom'
import { Button, Card, Skeleton } from '@/components/ui'
import { EmptyState, ErrorState, PageHeader, SlaBadge, StatusBadge } from '@/components/workflow'
import { useAuth } from '@/lib/auth'
import { extractErrorMessage } from '@/lib/errors'
import { formatTanggalJam } from '@/lib/format'
import { fetchWargaSuratList } from '../queries'

export function SuratWargaListPage() {
  const { profile } = useAuth()
  const wargaId = profile?.id ?? ''

  const query = useQuery({
    queryKey: ['surat', 'warga', wargaId],
    queryFn: () => fetchWargaSuratList(wargaId),
    enabled: Boolean(wargaId),
  })

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Permohonan Surat"
        description="Ajukan surat keterangan desa dan pantau progres verifikasi RT, RW, hingga Admin Pusat."
        actions={
          <Link to="/app/surat/baru">
            <Button>
              <AppIcon name="plus" aria-hidden="true" className="size-4" />
              Ajukan Surat
            </Button>
          </Link>
        }
      />

      {query.isLoading ? (
        <div className="grid gap-3" aria-label="Memuat daftar surat">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={extractErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : !query.data || query.data.length === 0 ? (
        <EmptyState
          icon={<AppIcon name="document" aria-hidden="true" className="size-6" />}
          title="Belum ada permohonan surat"
          description="Anda belum pernah mengajukan surat keterangan. Mulai pengajuan baru sesuai kebutuhan Anda."
          action={
            <Link to="/app/surat/baru">
              <Button>Ajukan Surat Pertama</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3">
          {query.data.map((item) => (
            <Card key={item.id} className="p-4 transition-shadow hover:shadow-md sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      {item.kode_resi}
                    </span>
                    <StatusBadge status={item.status} jenis="surat" />
                    <SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} />
                  </div>
                  <h2 className="text-base font-bold text-slate-950">
                    <Link
                      to={`/app/surat/${item.id}`}
                      className="hover:text-teal-800 hover:underline focus-visible:outline-none"
                    >
                      {item.jenis_surat?.nama ?? item.jenis_surat_kode}
                    </Link>
                  </h2>
                  <p className="text-sm text-slate-600">
                    Diajukan {formatTanggalJam(item.submitted_at)}
                    {item.nomor_surat ? ` · Nomor: ${item.nomor_surat}` : ''}
                  </p>
                  {item.status === 'revisi' && (
                    <p className="text-sm font-medium text-blue-800">
                      Perlu perbaikan Anda — buka detail untuk mengirim revisi.
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  {item.status === 'disetujui' && (
                    <Link to={`/app/surat/${item.id}/cetak`}>
                      <Button variant="outline" size="sm">
                        Cetak Surat
                      </Button>
                    </Link>
                  )}
                  <Link to={`/app/surat/${item.id}`}>
                    <Button variant="secondary" size="sm">
                      Lihat Detail
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
