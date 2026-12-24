import { useMemo, useState } from 'react'
import { AppIcon } from '@/components/icons'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge, Button, Card, ConfirmDialog, Field, Input, Select, Skeleton } from '@/components/ui'
import {
  EmptyState,
  ErrorState,
  PageHeader,
  SlaBadge,
  StatCard,
  StatusBadge,
} from '@/components/workflow'
import { extractErrorMessage } from '@/lib/errors'
import { formatAngka, formatRupiah, formatTanggal, formatTanggalJam } from '@/lib/format'
import { queryClient } from '@/lib/query'
import { STATUS_LABEL } from '@/lib/status'
import type { StatusBansos } from '@/types/domain'
import { ProgramFormDialog } from '../components/ProgramFormDialog'
import {
  fetchProgramBansosPublik,
  fetchProgramPendaftarList,
  kelolaProgramBansos,
} from '../queries'

const BANSOS_STATUS_OPTIONS: { value: StatusBansos; label: string }[] = [
  { value: 'menunggu_rt', label: STATUS_LABEL.menunggu_rt },
  { value: 'menunggu_rw', label: STATUS_LABEL.menunggu_rw },
  { value: 'menunggu_pusat', label: STATUS_LABEL.menunggu_pusat },
  { value: 'revisi', label: STATUS_LABEL.revisi },
  { value: 'disetujui', label: STATUS_LABEL.disetujui },
  { value: 'tersalurkan', label: STATUS_LABEL.tersalurkan },
  { value: 'ditolak', label: STATUS_LABEL.ditolak },
  { value: 'dibatalkan', label: STATUS_LABEL.dibatalkan },
]

export function BansosPusatProgramDetailPage() {
  const { programId = '' } = useParams()
  const [statusFilter, setStatusFilter] = useState<StatusBansos | ''>('')
  const [search, setSearch] = useState('')
  const [editOpen, setEditOpen] = useState(false)
  const [toggleOpen, setToggleOpen] = useState(false)

  const programQuery = useQuery({
    queryKey: ['bansos', 'program-publik'],
    queryFn: fetchProgramBansosPublik,
  })

  const allPendaftarQuery = useQuery({
    queryKey: ['bansos', 'program-pendaftar', programId, ''],
    queryFn: () => fetchProgramPendaftarList(programId, ''),
    enabled: Boolean(programId),
  })

  const filteredPendaftarQuery = useQuery({
    queryKey: ['bansos', 'program-pendaftar', programId, statusFilter],
    queryFn: () => fetchProgramPendaftarList(programId, statusFilter),
    enabled: Boolean(programId),
  })

  const program = useMemo(
    () => programQuery.data?.find((item) => item.id === programId) ?? null,
    [programQuery.data, programId],
  )

  const totalPendaftar = allPendaftarQuery.data?.length ?? 0
  const locked = totalPendaftar > 0

  const toggleMutation = useMutation({
    mutationFn: () => {
      if (!program) throw new Error('DATA_TIDAK_DITEMUKAN|Program tidak ditemukan')
      return kelolaProgramBansos(program.dibuka ? 'tutup' : 'buka', program.id)
    },
    onSuccess: async () => {
      toast.success(
        program?.dibuka ? 'Pendaftaran program ditutup.' : 'Pendaftaran program dibuka.',
      )
      setToggleOpen(false)
      await queryClient.invalidateQueries({ queryKey: ['bansos'] })
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err))
    },
  })

  const visibleList = useMemo(() => {
    const rows = filteredPendaftarQuery.data ?? []
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((row) => {
      const nama = row.pemohon?.nama_lengkap?.toLowerCase() ?? ''
      const nik = row.pemohon?.nik?.toLowerCase() ?? ''
      const resi = row.kode_resi.toLowerCase()
      return nama.includes(q) || nik.includes(q) || resi.includes(q)
    })
  }, [filteredPendaftarQuery.data, search])

  return (
    <div className="grid gap-6">
      <PageHeader
        title={program?.nama ?? 'Detail Program Bansos'}
        description={
          program
            ? `${program.kategori} · Periode ${formatTanggal(program.periode_mulai)} – ${formatTanggal(program.periode_selesai)}`
            : undefined
        }
        backTo="/pusat/bansos"
        actions={
          program ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={locked}
                title={
                  locked
                    ? 'Program tidak dapat diubah karena sudah memiliki pendaftar'
                    : 'Ubah data program'
                }
                onClick={() => setEditOpen(true)}
              >
                <AppIcon name="edit" className="h-4 w-4" aria-hidden="true" />
                {locked ? 'Ubah (Terkunci)' : 'Ubah Program'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setToggleOpen(true)}>
                {program.dibuka ? 'Tutup Pendaftaran' : 'Buka Pendaftaran'}
              </Button>
            </div>
          ) : undefined
        }
      />

      {programQuery.isLoading ? (
        <Skeleton className="h-32 w-full rounded-2xl" />
      ) : programQuery.isError ? (
        <ErrorState
          message={extractErrorMessage(programQuery.error)}
          onRetry={() => void programQuery.refetch()}
        />
      ) : !program ? (
        <ErrorState
          title="Program tidak ditemukan"
          message="Program bantuan sosial tidak tersedia."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Kuota Program" value={formatAngka(program.kuota)} />
            <StatCard label="Kuota Terisi" value={formatAngka(program.terisi)} tone="teal" />
            <StatCard
              label="Sisa Kuota"
              value={formatAngka(program.sisa)}
              tone={program.sisa > 0 ? 'default' : 'amber'}
            />
            <StatCard label="Total Pendaftar" value={formatAngka(totalPendaftar)} />
          </div>

          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={program.dibuka ? 'green' : 'amber'}>
                {program.dibuka ? 'Pendaftaran Dibuka' : 'Pendaftaran Ditutup'}
              </Badge>
              <Badge tone="neutral">{program.kategori}</Badge>
            </div>
            <p className="mt-2 text-sm text-slate-700">{program.deskripsi}</p>
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Filter Status" htmlFor="filter-status-bansos">
                <Select
                  id="filter-status-bansos"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusBansos | '')}
                  placeholder="Semua status"
                  options={BANSOS_STATUS_OPTIONS}
                />
              </Field>
              <Field label="Cari Pendaftar" htmlFor="cari-pendaftar-bansos">
                <div className="relative">
                  <AppIcon name="search"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="cari-pendaftar-bansos"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Nama, NIK, atau kode resi…"
                    className="pl-9"
                  />
                </div>
              </Field>
            </div>
          </Card>

          {filteredPendaftarQuery.isLoading ? (
            <div className="grid gap-3">
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
          ) : filteredPendaftarQuery.isError ? (
            <ErrorState
              message={extractErrorMessage(filteredPendaftarQuery.error)}
              onRetry={() => void filteredPendaftarQuery.refetch()}
            />
          ) : !visibleList.length ? (
            <EmptyState
              title="Tidak ada pendaftar"
              description={
                statusFilter || search
                  ? 'Tidak ada pendaftaran yang cocok dengan filter atau pencarian Anda.'
                  : 'Belum ada warga yang mendaftar pada program ini.'
              }
            />
          ) : (
            <div className="grid gap-3">
              {visibleList.map((row) => {
                const wilayah =
                  row.pemohon?.rt?.kode && row.pemohon?.rw?.kode
                    ? `${row.pemohon.rt.kode} / ${row.pemohon.rw.kode}`
                    : '—'
                return (
                  <Card key={row.id} className="p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={row.status} jenis="bansos" />
                          <SlaBadge status={row.status} stageEnteredAt={row.stage_entered_at} />
                          <span className="font-mono text-xs font-semibold text-slate-600">
                            {row.kode_resi}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-950">
                          {row.pemohon?.nama_lengkap ?? 'Warga'}{' '}
                          <span className="text-xs font-normal text-slate-500">({wilayah})</span>
                        </h3>
                        <p className="text-xs text-slate-600">
                          Penghasilan: {formatRupiah(Number(row.penghasilan ?? 0))} · Tanggungan:{' '}
                          {formatAngka(Number(row.tanggungan ?? 0))} · Diajukan{' '}
                          {formatTanggalJam(row.submitted_at)}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <Link to={`/admin/bansos/${row.id}`}>
                          <Button variant="outline" size="sm">
                            Periksa / Proses
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}

          <ProgramFormDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            program={program}
          />

          <ConfirmDialog
            open={toggleOpen}
            onOpenChange={setToggleOpen}
            title={
              program.dibuka ? 'Tutup Pendaftaran Program?' : 'Buka Pendaftaran Program?'
            }
            description={
              program.dibuka
                ? 'Warga tidak lagi dapat mengirim pendaftaran baru setelah ditutup.'
                : 'Warga dapat mendaftar selama hari ini berada dalam periode program.'
            }
            confirmLabel={program.dibuka ? 'Ya, Tutup' : 'Ya, Buka'}
            variant={program.dibuka ? 'danger' : 'primary'}
            loading={toggleMutation.isPending}
            onConfirm={() => toggleMutation.mutate()}
          />
        </>
      )}
    </div>
  )
}
