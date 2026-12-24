import { useMemo, useState } from 'react'
import { AppIcon } from '@/components/icons'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, Card, ConfirmDialog, Skeleton } from '@/components/ui'
import { EmptyState, ErrorState, PageHeader } from '@/components/workflow'
import { extractErrorMessage } from '@/lib/errors'
import { formatAngka, formatTanggal } from '@/lib/format'
import { queryClient } from '@/lib/query'
import { ProgramFormDialog } from '../components/ProgramFormDialog'
import {
  fetchAllBansosPendaftaranSummary,
  fetchProgramBansosPublik,
  kelolaProgramBansos,
} from '../queries'
import type { ProgramBansosPublik } from '../types'

interface ToggleTarget {
  program: ProgramBansosPublik
  mode: 'buka' | 'tutup'
}

export function BansosPusatListPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editingProgram, setEditingProgram] = useState<ProgramBansosPublik | null>(null)
  const [toggleTarget, setToggleTarget] = useState<ToggleTarget | null>(null)

  const programQuery = useQuery({
    queryKey: ['bansos', 'program-publik'],
    queryFn: fetchProgramBansosPublik,
  })

  const summaryQuery = useQuery({
    queryKey: ['bansos', 'pusat-summary'],
    queryFn: fetchAllBansosPendaftaranSummary,
  })

  const countsByProgram = useMemo(() => {
    const map = new Map<
      string,
      { total: number; menunggu: number; disetujui: number; tersalurkan: number }
    >()
    for (const row of summaryQuery.data ?? []) {
      const current = map.get(row.program_id) ?? {
        total: 0,
        menunggu: 0,
        disetujui: 0,
        tersalurkan: 0,
      }
      current.total += 1
      if (['menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'revisi'].includes(row.status)) {
        current.menunggu += 1
      } else if (row.status === 'disetujui') {
        current.disetujui += 1
      } else if (row.status === 'tersalurkan') {
        current.tersalurkan += 1
      }
      map.set(row.program_id, current)
    }
    return map
  }, [summaryQuery.data])

  const toggleMutation = useMutation({
    mutationFn: ({ program, mode }: ToggleTarget) => kelolaProgramBansos(mode, program.id),
    onSuccess: async (_, vars) => {
      toast.success(
        vars.mode === 'buka'
          ? 'Pendaftaran program dibuka.'
          : 'Pendaftaran program ditutup.',
      )
      setToggleTarget(null)
      await queryClient.invalidateQueries({ queryKey: ['bansos'] })
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err))
    },
  })

  const isLoading = programQuery.isLoading || summaryQuery.isLoading
  const isError = programQuery.isError || summaryQuery.isError

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Kelola Program Bantuan Sosial"
        description="Buat program baru, atur status buka/tutup pendaftaran, dan pantau kuota serta daftar pendaftar."
        actions={
          <Button
            onClick={() => {
              setEditingProgram(null)
              setFormOpen(true)
            }}
          >
            <AppIcon name="plus" className="h-4 w-4" aria-hidden="true" />
            Buat Program
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid gap-4">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
        </div>
      ) : isError ? (
        <ErrorState
          message={extractErrorMessage(programQuery.error ?? summaryQuery.error)}
          onRetry={() => {
            void programQuery.refetch()
            void summaryQuery.refetch()
          }}
        />
      ) : !programQuery.data?.length ? (
        <EmptyState
          title="Belum ada program bansos"
          description="Buat program bantuan sosial pertama agar warga dapat mulai mendaftar."
          action={
            <Button
              onClick={() => {
                setEditingProgram(null)
                setFormOpen(true)
              }}
            >
              <AppIcon name="plus" className="h-4 w-4" aria-hidden="true" />
              Buat Program
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {programQuery.data.map((program) => {
            const counts = countsByProgram.get(program.id) ?? {
              total: 0,
              menunggu: 0,
              disetujui: 0,
              tersalurkan: 0,
            }
            const locked = counts.total > 0

            return (
              <Card key={program.id} className="p-5 sm:p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="text-sm font-semibold text-slate-900">{program.kategori}</span>
                      <span className={`border-l-2 py-1 pl-3 text-sm font-semibold ${program.dibuka ? 'border-emerald-700 text-emerald-800' : 'border-slate-400 text-slate-600'}`}>
                        {program.dibuka ? 'Pendaftaran dibuka' : 'Pendaftaran ditutup'}
                      </span>
                      {locked && <span className="inline-flex items-center gap-1.5 text-xs text-slate-500"><AppIcon name="lock" className="h-3 w-3" aria-hidden="true" />Data inti terkunci</span>}
                    </div>

                    <h2 className="text-lg font-bold text-slate-950">{program.nama}</h2>
                    <p className="text-sm text-slate-700">{program.deskripsi}</p>

                    <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <AppIcon name="calendar" className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        {formatTanggal(program.periode_mulai)} –{' '}
                        {formatTanggal(program.periode_selesai)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <AppIcon name="users" className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        Kuota terisi:{' '}
                        <strong className="text-slate-900">
                          {formatAngka(program.terisi)} / {formatAngka(program.kuota)}
                        </strong>{' '}
                        (sisa {formatAngka(program.sisa)})
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1 text-xs">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                        Total pendaftar: {formatAngka(counts.total)}
                      </span>
                      <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-medium text-amber-800">
                        Diproses: {formatAngka(counts.menunggu)}
                      </span>
                      <span className="rounded-lg bg-teal-50 px-2.5 py-1 font-medium text-teal-800">
                        Disetujui: {formatAngka(counts.disetujui)}
                      </span>
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800">
                        Tersalurkan: {formatAngka(counts.tersalurkan)}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link to={`/pusat/bansos/${program.id}`}>
                      <Button variant="primary" size="sm">
                        Daftar Pendaftar
                      </Button>
                    </Link>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={locked}
                      title={
                        locked
                          ? 'Program tidak dapat diubah karena sudah memiliki pendaftar'
                          : 'Ubah data program'
                      }
                      onClick={() => {
                        setEditingProgram(program)
                        setFormOpen(true)
                      }}
                    >
                      <AppIcon name="edit" className="h-4 w-4" aria-hidden="true" />
                      {locked ? 'Ubah (Terkunci)' : 'Ubah'}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setToggleTarget({
                          program,
                          mode: program.dibuka ? 'tutup' : 'buka',
                        })
                      }
                    >
                      {program.dibuka ? 'Tutup' : 'Buka'}
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <ProgramFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        program={editingProgram}
      />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onOpenChange={(open) => {
          if (!open && !toggleMutation.isPending) setToggleTarget(null)
        }}
        title={
          toggleTarget?.mode === 'buka'
            ? 'Buka Pendaftaran Program?'
            : 'Tutup Pendaftaran Program?'
        }
        description={
          toggleTarget?.mode === 'buka'
            ? `Warga akan dapat mendaftar pada program "${toggleTarget.program.nama}" selama berada dalam periode pendaftaran.`
            : `Pendaftaran baru untuk "${toggleTarget?.program.nama}" akan dihentikan. Pendaftaran yang sudah masuk tetap dapat diproses.`
        }
        confirmLabel={toggleTarget?.mode === 'buka' ? 'Ya, Buka' : 'Ya, Tutup'}
        variant={toggleTarget?.mode === 'tutup' ? 'danger' : 'primary'}
        loading={toggleMutation.isPending}
        onConfirm={() => {
          if (toggleTarget) toggleMutation.mutate(toggleTarget)
        }}
      />
    </div>
  )
}
