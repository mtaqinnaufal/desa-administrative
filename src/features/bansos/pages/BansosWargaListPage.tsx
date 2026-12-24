import { useMemo } from 'react'
import { AppIcon } from '@/components/icons'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Button, Card, Skeleton } from '@/components/ui'
import { EmptyState, ErrorState, PageHeader, SlaBadge, StatusBadge } from '@/components/workflow'
import { useAuth } from '@/lib/auth'
import { extractErrorMessage } from '@/lib/errors'
import { formatAngka, formatTanggal, formatTanggalJam, todayWIB } from '@/lib/format'
import { fetchProgramBansosPublik, fetchWargaBansosList } from '../queries'
import { isProgramOpenForRegistration } from '../schema'
import type { BansosPendaftaranWargaItem } from '../types'

export function BansosWargaListPage() {
  const { profile } = useAuth()
  const today = todayWIB()

  const programQuery = useQuery({
    queryKey: ['bansos', 'program-publik'],
    queryFn: fetchProgramBansosPublik,
  })

  const pendaftaranQuery = useQuery({
    queryKey: ['bansos', 'warga-list', profile?.id],
    queryFn: () => fetchWargaBansosList(profile!.id),
    enabled: Boolean(profile?.id),
  })

  const pendaftaranByProgramId = useMemo(() => {
    const map = new Map<string, BansosPendaftaranWargaItem>()
    for (const item of pendaftaranQuery.data ?? []) {
      map.set(item.program_id, item)
    }
    return map
  }, [pendaftaranQuery.data])

  return (
    <div className="grid gap-8">
      <PageHeader
        title="Bantuan Sosial"
        description="Lihat program bantuan sosial desa yang tersedia, kuota penerima, serta pantau status pendaftaran Anda."
      />

      {/* Section: Pendaftaran Saya */}
      <section aria-labelledby="heading-pendaftaran-saya" className="grid gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="heading-pendaftaran-saya" className="text-lg font-bold text-slate-900">
            Pendaftaran Saya
          </h2>
          {pendaftaranQuery.data && pendaftaranQuery.data.length > 0 && (
            <span className="text-sm text-slate-600">
              {formatAngka(pendaftaranQuery.data.length)} pendaftaran
            </span>
          )}
        </div>

        {pendaftaranQuery.isLoading ? (
          <div className="grid gap-3">
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
        ) : pendaftaranQuery.isError ? (
          <ErrorState
            message={extractErrorMessage(pendaftaranQuery.error)}
            onRetry={() => void pendaftaranQuery.refetch()}
          />
        ) : !pendaftaranQuery.data?.length ? (
          <EmptyState
            title="Belum ada pendaftaran bansos"
            description="Anda belum mendaftar pada program bantuan sosial apa pun. Pilih program yang sedang dibuka di bawah untuk mendaftar."
          />
        ) : (
          <div className="grid gap-3">
            {pendaftaranQuery.data.map((item) => (
              <Card key={item.id} className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={item.status} jenis="bansos" />
                      <SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} />
                      <span className="font-mono text-xs font-semibold text-slate-600">
                        {item.kode_resi}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-950">
                      {item.bansos_program?.nama ?? 'Program Bantuan Sosial'}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {item.bansos_program?.kategori ?? 'Bansos'} · Didaftarkan{' '}
                      {formatTanggalJam(item.submitted_at)}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <Link to={`/app/bansos/pengajuan/${item.id}`}>
                      <Button variant="outline" size="sm">
                        Lihat Detail
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Section: Daftar Program Bansos */}
      <section aria-labelledby="heading-program-bansos" className="grid gap-4">
        <h2 id="heading-program-bansos" className="text-lg font-bold text-slate-900">
          Daftar Program Bantuan Sosial
        </h2>

        {programQuery.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-60 w-full rounded-2xl" />
            <Skeleton className="h-60 w-full rounded-2xl" />
          </div>
        ) : programQuery.isError ? (
          <ErrorState
            message={extractErrorMessage(programQuery.error)}
            onRetry={() => void programQuery.refetch()}
          />
        ) : !programQuery.data?.length ? (
          <EmptyState
            title="Belum ada program bantuan sosial"
            description="Saat ini belum ada program bantuan sosial yang dipublikasikan oleh Admin Pusat."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {programQuery.data.map((program) => {
              const existing = pendaftaranByProgramId.get(program.id)
              const { eligible, reason } = isProgramOpenForRegistration(program, today)
              const kuotaPersen =
                program.kuota > 0
                  ? Math.min(100, Math.round((program.terisi / program.kuota) * 100))
                  : 0

              return (
                <Card key={program.id} className="flex flex-col justify-between p-5 sm:p-6">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Program bantuan</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">{program.kategori}</p>
                      </div>
                      <span className={`border-l-2 py-1 pl-3 text-sm font-semibold ${eligible ? 'border-emerald-700 text-emerald-800' : 'border-amber-600 text-amber-900'}`}>
                        {eligible ? 'Pendaftaran dibuka' : program.dibuka ? 'Di luar periode' : 'Pendaftaran ditutup'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-950">{program.nama}</h3>
                      <p className="mt-1.5 text-sm text-slate-700">{program.deskripsi}</p>
                    </div>

                    <div className="grid gap-2 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
                      <div className="flex items-center gap-2">
                        <AppIcon name="calendar" className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                        <span>
                          Periode: {formatTanggal(program.periode_mulai)} –{' '}
                          {formatTanggal(program.periode_selesai)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <AppIcon name="users" className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                        <span>
                          Kuota terisi:{' '}
                          <strong className="text-slate-900">
                            {formatAngka(program.terisi)} / {formatAngka(program.kuota)}
                          </strong>{' '}
                          (sisa {formatAngka(program.sisa)})
                        </span>
                      </div>
                      <div
                        className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-teal-600 transition-all"
                          style={{ width: `${kuotaPersen}%` }}
                        />
                      </div>
                    </div>

                    {program.syarat.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Persyaratan
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
                          {program.syarat.map((s, idx) => (
                            <li key={`${program.id}-syarat-${idx}`}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    {existing ? (
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-800">
                          <AppIcon name="check-circle" className="h-4 w-4" aria-hidden="true" />
                          Anda sudah terdaftar
                        </span>
                        <Link to={`/app/bansos/pengajuan/${existing.id}`}>
                          <Button variant="outline" size="sm">
                            <AppIcon name="file-check" className="h-4 w-4" aria-hidden="true" />
                            Lihat Pendaftaran
                          </Button>
                        </Link>
                      </div>
                    ) : eligible ? (
                      <Link to={`/app/bansos/${program.id}/daftar`} className="block">
                        <Button className="w-full">Daftar Program Ini</Button>
                      </Link>
                    ) : (
                      <div className="space-y-2">
                        <Button variant="outline" className="w-full" disabled>
                          <AppIcon name="lock" className="h-4 w-4" aria-hidden="true" />
                          Tidak Dapat Mendaftar
                        </Button>
                        {reason && <p className="text-xs text-slate-600">{reason}</p>}
                      </div>
                    )}
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
