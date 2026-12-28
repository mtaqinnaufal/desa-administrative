import { useMemo, useState } from 'react'
import { AppIcon } from '@/components/icons'
import type { IconName } from '@/components/icons'

import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { Badge, Card, Input, Select, Skeleton } from '@/components/ui'
import { EmptyState, ErrorState, PageHeader, SlaBadge, StatCard, StatusBadge } from '@/components/workflow'
import { extractErrorMessage } from '@/lib/errors'
import { formatAngka } from '@/lib/format'
import { STATUS_LABEL } from '@/lib/status'
import type { JenisLayanan, StatusLayanan } from '@/types/domain'
import { ANTREAN_MODULES, detailPath, fetchAntrean, fetchStatistikWilayah, type AntreanItem } from './data'

const MODULE_NAMES: Record<JenisLayanan, string> = { surat: 'Surat', pengaduan: 'Pengaduan', bansos: 'Bansos', aset: 'Aset' }
const MODULE_ICONS: Record<JenisLayanan, IconName> = { surat: 'document', pengaduan: 'megaphone', bansos: 'heart-hands', aset: 'package' }
const MODULE_TINTS: Record<JenisLayanan, string> = {
  surat: 'bg-plum-50 text-plum-700',
  pengaduan: 'bg-amber-50 text-amber-800',
  bansos: 'bg-hibiscus-50 text-hibiscus-700',
  aset: 'bg-sky-50 text-sky-800',
}
const STATUSES: StatusLayanan[] = ['menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'revisi', 'ditolak', 'dibatalkan', 'disetujui', 'selesai', 'tersalurkan', 'dipinjam', 'dikembalikan']

function ListLoading() {
  return <div className="grid gap-3" aria-label="Memuat antrean" aria-busy="true">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>
}

function RequestCard({ item }: { item: AntreanItem }) {
  return (
    <Card className="grid gap-4 p-4 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-plum-200 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">{MODULE_NAMES[item.modul]}</Badge>
          <StatusBadge status={item.status} jenis={item.modul} />
        </div>
        <h3 className="mt-2.5 truncate text-lg font-bold text-plum-950">{item.nama_pemohon}</h3>
        <p className="mt-0.5 break-all font-mono text-sm text-slate-600">{item.kode_resi}</p>
        {(item.judul || item.ringkasan) && <p className="mt-1.5 text-sm text-slate-600">{item.judul ?? item.ringkasan}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
        <SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} />
        <Link
          className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-plum-200 bg-white px-3.5 text-sm font-semibold text-plum-800 transition-colors hover:border-plum-300 hover:bg-plum-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          to={detailPath(item)}
        >
          Buka detail <AppIcon name="arrow-up-right" aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </Card>
  )
}

export function DasborWilayahPage() {
  const query = useQuery({ queryKey: ['statistik-wilayah'], queryFn: fetchStatistikWilayah })
  if (query.isPending) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-24" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Memuat dasbor wilayah" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      </div>
    )
  }
  if (query.isError) return <ErrorState message={extractErrorMessage(query.error)} onRetry={() => void query.refetch()} />
  const { data } = query
  return (
    <div className="grid gap-8">
      <PageHeader
        title="Dasbor wilayah"
        description={`Ringkasan layanan untuk ${data.lingkup.nama}. Tugas menunggu tahap Anda.`}
        actions={
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition-[background-color,transform] hover:bg-teal-800 active:scale-[0.97] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            to="/admin/antrean"
          >
            Buka antrean
            <AppIcon name="arrow-right" aria-hidden="true" className="size-4" />
          </Link>
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Ringkasan wilayah">
        <StatCard icon={<AppIcon name="inbox" className="size-5" />} label="Menunggu tindakan saya" value={formatAngka(data.menunggu.total)} hint="Rincian per modul di bawah" />
        <StatCard icon={<AppIcon name="clock" className="size-5" />} label="Mendekati tenggat" value={formatAngka(data.mendekati_tenggat)} tone="amber" />
        <StatCard icon={<AppIcon name="alert" className="size-5" />} label="Terlambat" value={formatAngka(data.terlambat)} tone="red" />
        <StatCard icon={<AppIcon name="check-circle" className="size-5" />} label="Selesai 30 hari" value={formatAngka(data.selesai_30_hari)} tone="green" />
      </section>

      <section aria-labelledby="modul-wilayah-title">
        <div className="mb-4">
          <h2 id="modul-wilayah-title" className="text-2xl font-bold text-plum-950">Ringkasan per modul</h2>
          <p className="mt-1 text-sm text-slate-600">Jumlah pengajuan yang menunggu tindakan pada tahap wilayah Anda.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ANTREAN_MODULES.map((modul) => {
            const icon = MODULE_ICONS[modul]
            return (
              <Card key={modul} className="group flex items-center justify-between gap-4 p-5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-plum-200">
                <div className="flex items-center gap-3">
                  <span className={`inline-flex size-11 items-center justify-center rounded-full ${MODULE_TINTS[modul]}`}>
                    <AppIcon name={icon} className="size-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-plum-950">{MODULE_NAMES[modul]}</p>
                    <p className="mt-0.5 text-sm text-slate-600">Menunggu tindakan</p>
                  </div>
                </div>
                <p className="font-display text-3xl font-extrabold tabular-nums text-plum-950">{formatAngka(data.menunggu[modul])}</p>
              </Card>
            )
          })}
        </div>
      </section>

      <Link
        className="inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-xl border border-plum-200 bg-white px-5 text-sm font-semibold text-plum-800 transition-colors hover:border-plum-300 hover:bg-plum-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
        to="/admin/antrean"
      >
        Lihat semua pengajuan menunggu <AppIcon name="arrow-up-right" aria-hidden="true" className="size-4" />
      </Link>
    </div>
  )
}

export function AntreanWilayahPage() {
  const { profile } = useAuth()
  const role = profile?.role === 'admin_rw' ? 'admin_rw' : 'admin_rt'
  const [module, setModule] = useState<JenisLayanan | ''>('')
  const [status, setStatus] = useState<StatusLayanan | ''>('')
  const [search, setSearch] = useState('')
  const query = useQuery({ queryKey: ['antrean-wilayah', role, module, status], queryFn: () => fetchAntrean(role, module, status) })
  const items = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase('id-ID')
    return (query.data ?? []).filter((item) => !needle || item.nama_pemohon.toLocaleLowerCase('id-ID').includes(needle) || item.kode_resi.toLocaleLowerCase('id-ID').includes(needle))
  }, [query.data, search])
  return (
    <div className="grid gap-6">
      <PageHeader
        title="Antrean wilayah"
        description={`Pengajuan yang menunggu tindakan tahap ${role === 'admin_rt' ? 'RT' : 'RW'}, dari tenggat paling dekat.`}
      />
      <Card className="grid gap-4 bg-plum-50/40 p-4 sm:grid-cols-3 sm:p-5">
        <div>
          <label htmlFor="wilayah-modul" className="mb-1.5 block text-sm font-semibold text-plum-900">Modul</label>
          <Select id="wilayah-modul" value={module} onChange={(e) => setModule(e.target.value as JenisLayanan | '')} options={ANTREAN_MODULES.map((m) => ({ value: m, label: MODULE_NAMES[m] }))} placeholder="Semua modul" />
        </div>
        <div>
          <label htmlFor="wilayah-status" className="mb-1.5 block text-sm font-semibold text-plum-900">Status</label>
          <Select id="wilayah-status" value={status} onChange={(e) => setStatus(e.target.value as StatusLayanan | '')} options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} placeholder="Semua status" />
        </div>
        <div>
          <label htmlFor="wilayah-search" className="mb-1.5 block text-sm font-semibold text-plum-900">Cari pemohon atau resi</label>
          <div className="relative">
            <AppIcon name="search" aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <Input id="wilayah-search" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nama atau LDS-." />
          </div>
        </div>
      </Card>

      {query.isPending ? (
        <ListLoading />
      ) : query.isError ? (
        <ErrorState message={extractErrorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title={search ? 'Tidak ada hasil pencarian' : 'Antrean kosong'}
          description={search ? 'Coba nama atau kode resi lain.' : 'Belum ada pengajuan yang menunggu tindakan pada tahap ini.'}
        />
      ) : (
        <>
          <p className="text-sm text-slate-600" aria-live="polite">{formatAngka(items.length)} pengajuan ditampilkan</p>
          <div className="hidden overflow-hidden rounded-2xl border border-plum-100 bg-white md:block">
            <table className="w-full table-fixed text-left">
              <thead className="border-b border-plum-100 bg-plum-50/60 text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
                <tr>
                  <th scope="col" className="w-28 px-4 py-3">Modul</th>
                  <th scope="col" className="px-4 py-3">Pemohon / Resi</th>
                  <th scope="col" className="w-56 px-4 py-3">Status</th>
                  <th scope="col" className="w-52 px-4 py-3">Tenggat</th>
                  <th scope="col" className="w-32 px-4 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum-100">
                {items.map((item) => (
                  <tr key={`${item.modul}-${item.id}`} className="transition-colors hover:bg-plum-50/40">
                    <td className="px-4 py-4"><Badge tone="blue">{MODULE_NAMES[item.modul]}</Badge></td>
                    <td className="px-4 py-4">
                      <p className="truncate font-semibold text-plum-950">{item.nama_pemohon}</p>
                      <p className="mt-1 truncate font-mono text-sm text-slate-600">{item.kode_resi}</p>
                    </td>
                    <td className="px-4 py-4"><StatusBadge status={item.status} jenis={item.modul} /></td>
                    <td className="px-4 py-4"><SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} /></td>
                    <td className="px-4 py-4">
                      <Link
                        className="inline-flex min-h-10 items-center rounded-xl border border-plum-200 px-3.5 text-sm font-semibold text-plum-800 transition-colors hover:border-plum-300 hover:bg-plum-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                        to={detailPath(item)}
                      >
                        Buka detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 md:hidden">
            {items.map((item) => <RequestCard key={`${item.modul}-${item.id}`} item={item} />)}
          </div>
        </>
      )}
    </div>
  )
}

export function AntreanPusatPage() {
  const [module, setModule] = useState<JenisLayanan | ''>('')
  const [status, setStatus] = useState<StatusLayanan | ''>('')
  const [search, setSearch] = useState('')
  const queue = useQuery({ queryKey: ['antrean', 'admin_pusat', module, status], queryFn: () => fetchAntrean('admin_pusat', module, status) })
  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('id-ID')
    return (queue.data ?? []).filter((item) => !q || item.nama_pemohon.toLocaleLowerCase('id-ID').includes(q) || item.kode_resi.toLowerCase().includes(q))
  }, [queue.data, search])
  return (
    <div className="grid gap-6">
      <PageHeader
        title="Antrean Admin Pusat"
        description="Pengajuan lintas wilayah yang menunggu keputusan tahap Pusat, dari tenggat paling dekat."
      />
      <Card className="grid gap-4 bg-plum-50/40 p-4 sm:grid-cols-3 sm:p-5">
        <div>
          <label htmlFor="pusat-modul" className="mb-1.5 block text-sm font-semibold text-plum-900">Modul</label>
          <Select id="pusat-modul" value={module} onChange={(e) => setModule(e.target.value as JenisLayanan | '')} options={ANTREAN_MODULES.map((m) => ({ value: m, label: MODULE_NAMES[m] }))} placeholder="Semua modul" />
        </div>
        <div>
          <label htmlFor="pusat-status" className="mb-1.5 block text-sm font-semibold text-plum-900">Status</label>
          <Select id="pusat-status" value={status} onChange={(e) => setStatus(e.target.value as StatusLayanan | '')} options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} placeholder="Semua status" />
        </div>
        <div>
          <label htmlFor="pusat-search" className="mb-1.5 block text-sm font-semibold text-plum-900">Cari pemohon atau resi</label>
          <div className="relative">
            <AppIcon name="search" aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <Input id="pusat-search" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nama atau LDS-." />
          </div>
        </div>
      </Card>

      {queue.isPending ? (
        <ListLoading />
      ) : queue.isError ? (
        <ErrorState message={extractErrorMessage(queue.error)} onRetry={() => void queue.refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={search ? 'Tidak ada hasil pencarian' : 'Antrean kosong'}
          description={search ? 'Coba nama atau kode resi lain.' : 'Belum ada pengajuan menunggu keputusan Admin Pusat.'}
        />
      ) : (
        <>
          <p className="text-sm text-slate-600" aria-live="polite">{formatAngka(filtered.length)} pengajuan ditampilkan</p>
          <div className="grid gap-3">
            {filtered.map((item) => <RequestCard key={`${item.modul}-${item.id}`} item={item} />)}
          </div>
        </>
      )}
    </div>
  )
}
