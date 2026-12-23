import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, Search } from 'lucide-react'
import { Badge, Button, Card, Input, Select } from '@/components/ui'
import { EmptyState, ErrorState, PageHeader, SlaBadge, StatCard, StatusBadge } from '@/components/workflow'
import { extractErrorMessage } from '@/lib/errors'
import { formatAngka } from '@/lib/format'
import { STATUS_LABEL } from '@/lib/status'
import type { JenisLayanan, StatusLayanan } from '@/types/domain'
import { ANTREAN_MODULES, detailPath, fetchAntrean, fetchStatistikWilayah, type AntreanItem } from './data'

const MODULE_NAMES: Record<JenisLayanan, string> = { surat: 'Surat', pengaduan: 'Pengaduan', bansos: 'Bansos', aset: 'Aset' }
const STATUSES: StatusLayanan[] = ['menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'revisi', 'ditolak', 'dibatalkan', 'disetujui', 'selesai', 'tersalurkan', 'dipinjam', 'dikembalikan']

function ListLoading() {
  return <div className="grid gap-3" aria-label="Memuat antrean">{Array.from({ length: 4 }, (_, i) => <Card key={i} className="h-28 animate-pulse bg-slate-100" />)}</div>
}

function RequestCard({ item }: { item: AntreanItem }) {
  return <Card className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5">
    <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge tone="blue">{MODULE_NAMES[item.modul]}</Badge><StatusBadge status={item.status} jenis={item.modul} /></div><h3 className="mt-2 truncate font-bold text-slate-950">{item.nama_pemohon}</h3><p className="mt-1 break-all text-sm text-slate-600">{item.kode_resi}</p>{(item.judul || item.ringkasan) && <p className="mt-1 text-sm text-slate-600">{item.judul ?? item.ringkasan}</p>}</div>
    <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end"><SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} /><Button asChild variant="outline" size="sm"><Link to={detailPath(item)}>Buka detail <ArrowUpRight aria-hidden="true" className="size-4" /></Link></Button></div>
  </Card>
}

export function DasborWilayahPage() {
  const query = useQuery({ queryKey: ['statistik-wilayah'], queryFn: fetchStatistikWilayah })
  if (query.isPending) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Card key={i} className="h-28 animate-pulse bg-slate-100" />)}</div>
  if (query.isError) return <ErrorState message={extractErrorMessage(query.error)} onRetry={() => void query.refetch()} />
  const { data } = query
  return <div className="grid gap-6"><PageHeader title="Dasbor wilayah" description={`Ringkasan layanan untuk ${data.lingkup.nama}. Tugas menunggu tahap Anda.`} actions={<Button asChild><Link to="/admin/antrean">Buka antrean</Link></Button>} />
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Ringkasan wilayah"><StatCard label="Menunggu tindakan saya" value={formatAngka(data.menunggu.total)} hint="Rincian per modul di bawah" /><StatCard label="Mendekati tenggat" value={formatAngka(data.mendekati_tenggat)} tone="amber" /><StatCard label="Terlambat" value={formatAngka(data.terlambat)} tone="red" /><StatCard label="Selesai 30 hari" value={formatAngka(data.selesai_30_hari)} tone="green" /></section>
    <section><PageHeader title="Ringkasan per modul" description="Jumlah pengajuan yang menunggu tindakan pada tahap wilayah Anda." /><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{ANTREAN_MODULES.map((modul) => <Card key={modul} className="flex items-center justify-between p-5"><div><p className="font-semibold">{MODULE_NAMES[modul]}</p><p className="mt-1 text-sm text-slate-600">Menunggu tindakan</p></div><p className="text-2xl font-bold text-teal-900">{formatAngka(data.menunggu[modul])}</p></Card>)}</div></section>
    <Button asChild variant="outline"><Link to="/admin/antrean">Lihat semua pengajuan menunggu <ArrowUpRight aria-hidden="true" className="size-4" /></Link></Button>
  </div>
}

export function AntreanWilayahPage() {
  const [role, setRole] = useState<'admin_rt' | 'admin_rw'>('admin_rt')
  const [module, setModule] = useState<JenisLayanan | ''>('')
  const [status, setStatus] = useState<StatusLayanan | ''>('')
  const [search, setSearch] = useState('')
  const query = useQuery({ queryKey: ['antrean-wilayah', role, module, status], queryFn: () => fetchAntrean(role, module, status) })
  const items = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase('id-ID')
    return (query.data ?? []).filter((item) => !needle || item.nama_pemohon.toLocaleLowerCase('id-ID').includes(needle) || item.kode_resi.toLocaleLowerCase('id-ID').includes(needle))
  }, [query.data, search])
  return <div className="grid gap-6"><PageHeader title="Antrean wilayah" description={`Pengajuan yang menunggu tindakan tahap ${role === 'admin_rt' ? 'RT' : 'RW'}, dari tenggat paling dekat.`} />
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter antrean tahap"><Button variant={role === 'admin_rt' ? 'primary' : 'outline'} onClick={() => setRole('admin_rt')} aria-pressed={role === 'admin_rt'}>Menunggu RT</Button><Button variant={role === 'admin_rw' ? 'primary' : 'outline'} onClick={() => setRole('admin_rw')} aria-pressed={role === 'admin_rw'}>Menunggu RW</Button></div>
    <Card className="grid gap-4 p-4 sm:grid-cols-3 sm:p-5"><div><label htmlFor="wilayah-modul" className="mb-1.5 block text-sm font-semibold">Modul</label><Select id="wilayah-modul" value={module} onChange={(e) => setModule(e.target.value as JenisLayanan | '')} options={ANTREAN_MODULES.map((m) => ({ value: m, label: MODULE_NAMES[m] }))} placeholder="Semua modul" /></div><div><label htmlFor="wilayah-status" className="mb-1.5 block text-sm font-semibold">Status</label><Select id="wilayah-status" value={status} onChange={(e) => setStatus(e.target.value as StatusLayanan | '')} options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} placeholder="Semua status" /></div><div><label htmlFor="wilayah-search" className="mb-1.5 block text-sm font-semibold">Cari pemohon atau resi</label><div className="relative"><Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" /><Input id="wilayah-search" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nama atau LDS-…" /></div></div></Card>
    {query.isPending ? <ListLoading /> : query.isError ? <ErrorState message={extractErrorMessage(query.error)} onRetry={() => void query.refetch()} /> : items.length === 0 ? <EmptyState title={search ? 'Tidak ada hasil pencarian' : 'Antrean kosong'} description={search ? 'Coba nama atau kode resi lain.' : 'Belum ada pengajuan yang menunggu tindakan pada tahap ini.'} /> : <><p className="text-sm text-slate-600" aria-live="polite">{formatAngka(items.length)} pengajuan ditampilkan</p><div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block"><table className="w-full table-fixed text-left"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600"><tr><th scope="col" className="w-28 px-4 py-3">Modul</th><th scope="col" className="px-4 py-3">Pemohon / Resi</th><th scope="col" className="w-56 px-4 py-3">Status</th><th scope="col" className="w-52 px-4 py-3">Tenggat</th><th scope="col" className="w-32 px-4 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{items.map((item) => <tr key={`${item.modul}-${item.id}`}><td className="px-4 py-4"><Badge tone="blue">{MODULE_NAMES[item.modul]}</Badge></td><td className="px-4 py-4"><p className="truncate font-semibold">{item.nama_pemohon}</p><p className="mt-1 truncate text-sm text-slate-600">{item.kode_resi}</p></td><td className="px-4 py-4"><StatusBadge status={item.status} jenis={item.modul} /></td><td className="px-4 py-4"><SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} /></td><td className="px-4 py-4"><Button asChild variant="outline" size="sm"><Link to={detailPath(item)}>Buka detail</Link></Button></td></tr>)}</tbody></table></div><div className="grid gap-3 md:hidden">{items.map((item) => <RequestCard key={`${item.modul}-${item.id}`} item={item} />)}</div></>}
  </div>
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
  return <div className="grid gap-6"><PageHeader title="Antrean Admin Pusat" description="Pengajuan lintas wilayah yang menunggu keputusan tahap Pusat, dari tenggat paling dekat." />
    <Card className="grid gap-4 p-4 sm:grid-cols-3 sm:p-5"><div><label htmlFor="pusat-modul" className="mb-1.5 block text-sm font-semibold">Modul</label><Select id="pusat-modul" value={module} onChange={(e) => setModule(e.target.value as JenisLayanan | '')} options={ANTREAN_MODULES.map((m) => ({ value: m, label: MODULE_NAMES[m] }))} placeholder="Semua modul" /></div><div><label htmlFor="pusat-status" className="mb-1.5 block text-sm font-semibold">Status</label><Select id="pusat-status" value={status} onChange={(e) => setStatus(e.target.value as StatusLayanan | '')} options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} placeholder="Semua status" /></div><div><label htmlFor="pusat-search" className="mb-1.5 block text-sm font-semibold">Cari pemohon atau resi</label><Input id="pusat-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nama atau LDS-…" /></div></Card>
    {queue.isPending ? <ListLoading /> : queue.isError ? <ErrorState message={extractErrorMessage(queue.error)} onRetry={() => void queue.refetch()} /> : filtered.length === 0 ? <EmptyState title={search ? 'Tidak ada hasil pencarian' : 'Antrean kosong'} description={search ? 'Coba nama atau kode resi lain.' : 'Belum ada pengajuan menunggu keputusan Admin Pusat.'} /> : <><p className="text-sm text-slate-600" aria-live="polite">{formatAngka(filtered.length)} pengajuan ditampilkan</p><div className="grid gap-3">{filtered.map((item) => <RequestCard key={`${item.modul}-${item.id}`} item={item} />)}</div></>}
  </div>
}
