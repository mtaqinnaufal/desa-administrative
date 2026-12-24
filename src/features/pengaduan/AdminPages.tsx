import { useMemo, useState } from 'react'
import { AppIcon } from '@/components/icons'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import type { Pengaduan, StatusPengaduan } from '@/types/domain'
import { Alert, Card, Field, Input, Select } from '@/components/ui'
import { EmptyState, ErrorState, PageHeader, SlaBadge, StatusBadge } from '@/components/workflow'
import { Skeleton } from '@/components/ui'
import { supabase } from '@/lib/supabase'
import { PENGADUAN_KATEGORI } from './data'
import { PengaduanDetailPage } from './WargaPages'

const STATUS: StatusPengaduan[] = ['menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'revisi', 'selesai', 'ditolak', 'dibatalkan']
const STATUS_LABEL: Record<StatusPengaduan, string> = {
  menunggu_rt: 'Menunggu Verifikasi RT',
  menunggu_rw: 'Menunggu Verifikasi RW',
  menunggu_pusat: 'Menunggu Keputusan Admin Pusat',
  revisi: 'Perlu Revisi Warga',
  selesai: 'Selesai',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan',
}

export function AdminPengaduanListPage() {
  const [status, setStatus] = useState('')
  const [kategori, setKategori] = useState('')
  const [search, setSearch] = useState('')
  const query = useQuery({ queryKey: ['pengaduan', 'pusat'], queryFn: async () => {
    const { data, error } = await supabase.from('pengaduan').select('*').order('created_at', { ascending: false })
    if (error) throw error
    return data as Pengaduan[]
  } })
  const results = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase('id')
    return (query.data ?? []).filter((item) => (!status || item.status === status) && (!kategori || item.kategori === kategori) && (!needle || item.judul.toLocaleLowerCase('id').includes(needle) || item.kode_resi.toLocaleLowerCase('id').includes(needle)))
  }, [query.data, status, kategori, search])
  return <div className="grid gap-6">
    <PageHeader title="Semua pengaduan" description="Cari dan tinjau pengaduan warga beserta status tindak lanjutnya." />
    <Card className="grid gap-4 p-4 sm:grid-cols-3 sm:p-5">
      <Field label="Cari judul atau kode resi"><span className="relative"><AppIcon name="search" aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" /><Input className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Contoh: LDS-ADU atau jalan" /></span></Field>
      <Field label="Status"><Select value={status} onChange={(event) => setStatus(event.target.value)} placeholder="Semua status" options={STATUS.map((value) => ({ value, label: STATUS_LABEL[value] }))} /></Field>
      <Field label="Kategori"><Select value={kategori} onChange={(event) => setKategori(event.target.value)} placeholder="Semua kategori" options={PENGADUAN_KATEGORI.map((value) => ({ value, label: value }))} /></Field>
    </Card>
    {query.isPending ? <div className="grid gap-3" aria-label="Memuat pengaduan"><Skeleton className="h-36" /><Skeleton className="h-36" /></div> : query.isError ? <ErrorState title="Daftar pengaduan belum dapat dimuat" message="Silakan coba kembali." onRetry={() => void query.refetch()} /> : results.length === 0 ? <EmptyState title="Belum ada pengaduan" description="Belum ada pengaduan yang sesuai dengan filter." /> : <div className="grid gap-3">{results.map((item) => <Card key={item.id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><StatusBadge status={item.status} jenis="pengaduan" /><span className="text-sm text-slate-600">{item.kategori}</span></div><h2 className="mt-2 break-words font-bold text-slate-950">{item.judul}</h2><p className="mt-1 text-sm text-slate-600">{item.kode_resi}</p><SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} /></div><Link className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700" to={`/admin/pengaduan/${item.id}`}>Buka detail</Link></Card>)}</div>}
  </div>
}

export function AdminPengaduanDetailRoute() {
  return <div className="grid gap-4"><Alert tone="info" title="Tanggapan wajib untuk semua aksi">Setujui, Minta Revisi, dan Tolak harus disertai tanggapan 10-500 karakter.</Alert><PengaduanDetailPage admin /></div>
}
