import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, FileText, HandCoins, MessageSquareWarning, PackageCheck } from 'lucide-react'
import type { BansosPendaftaran, PeminjamanAset, Pengaduan, SuratPengajuan } from '@/types/domain'
import { Card, Skeleton } from '@/components/ui'
import { EmptyState, ErrorState, PageHeader } from '@/components/workflow'
import { withShell } from '@/app/guards'
import { useAuth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

interface DashboardData {
  surat: SuratPengajuan[]
  pengaduan: Pengaduan[]
  bansos: BansosPendaftaran[]
  aset: PeminjamanAset[]
}

const modul = [
  { key: 'surat', label: 'Surat', path: '/app/surat', icon: FileText },
  { key: 'pengaduan', label: 'Pengaduan', path: '/app/pengaduan', icon: MessageSquareWarning },
  { key: 'bansos', label: 'Bansos', path: '/app/bansos', icon: HandCoins },
  { key: 'aset', label: 'Peminjaman aset', path: '/app/aset', icon: PackageCheck },
] as const

async function loadDashboard(): Promise<DashboardData> {
  const [surat, pengaduan, bansos, aset] = await Promise.all([
    supabase.from('surat_pengajuan').select('id,kode_resi,status,submitted_at,stage_entered_at,jenis_surat_kode').order('created_at', { ascending: false }),
    supabase.from('pengaduan').select('id,kode_resi,status,submitted_at,stage_entered_at,judul').order('created_at', { ascending: false }),
    supabase.from('bansos_pendaftaran').select('id,kode_resi,status,submitted_at,stage_entered_at,program_id').order('created_at', { ascending: false }),
    supabase.from('peminjaman_aset').select('id,kode_resi,status,submitted_at,stage_entered_at,aset_id').order('created_at', { ascending: false }),
  ])
  for (const result of [surat, pengaduan, bansos, aset]) if (result.error) throw result.error
  return {
    surat: (surat.data ?? []) as SuratPengajuan[],
    pengaduan: (pengaduan.data ?? []) as Pengaduan[],
    bansos: (bansos.data ?? []) as BansosPendaftaran[],
    aset: (aset.data ?? []) as PeminjamanAset[],
  }
}

function statusSelesai(key: typeof modul[number]['key'], status: string) {
  if (key === 'surat') return status === 'disetujui'
  if (key === 'pengaduan') return status === 'selesai'
  if (key === 'bansos') return status === 'disetujui' || status === 'tersalurkan'
  return status === 'disetujui' || status === 'dipinjam' || status === 'dikembalikan'
}

function revisiPath(key: typeof modul[number]['key'], id: string) {
  if (key === 'surat') return `/app/surat/${id}`
  if (key === 'pengaduan') return `/app/pengaduan/${id}/revisi`
  if (key === 'bansos') return `/app/bansos/pengajuan/${id}`
  return `/app/aset/${id}`
}

export function WargaDashboard() {
  const { profile } = useAuth()
  const query = useQuery({ queryKey: ['dasbor-warga'], queryFn: loadDashboard })
  const revisi = useMemo(() => {
    if (!query.data) return []
    return modul.flatMap((item) => query.data[item.key].filter((row) => row.status === 'revisi').map((row) => ({ key: item.key, label: item.label, id: row.id, kode: row.kode_resi })))
  }, [query.data])
  return <div className="grid gap-6">
    <PageHeader title={`Selamat datang, ${profile?.nama_lengkap ?? 'Warga'}`} description={`Ringkasan layanan Anda${profile?.rt?.kode ? ` · ${profile.rt.kode}` : ''}${profile?.rw?.kode ? ` / ${profile.rw.kode}` : ''}.`} />
    {query.isPending ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Memuat ringkasan" aria-busy="true">{modul.map((item) => <Skeleton key={item.key} className="h-32" />)}</div> : query.isError ? <ErrorState title="Ringkasan belum dapat dimuat" message="Pengajuan Anda tetap aman. Coba muat kembali." onRetry={() => void query.refetch()} /> : <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan pengajuan">
        {modul.map((item) => {
          const rows = query.data[item.key]
          const menunggu = rows.filter((row) => row.status.startsWith('menunggu_')).length
          const butuhRevisi = rows.filter((row) => row.status === 'revisi').length
          const selesai = rows.filter((row) => statusSelesai(item.key, row.status)).length
          const Icon = item.icon
          return <Card key={item.key} className="grid gap-3 p-5"><div className="flex items-center justify-between"><h2 className="font-bold text-slate-950">{item.label}</h2><Icon aria-hidden="true" className="size-5 text-teal-800" /></div><p className="text-3xl font-bold tabular-nums">{rows.length}</p><p className="text-sm text-slate-600">{menunggu} menunggu · {butuhRevisi} revisi · {selesai} selesai</p><Link className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-teal-900 hover:underline" to={item.path}>Lihat pengajuan <ArrowRight aria-hidden="true" className="size-4" /></Link></Card>
        })}
      </section>
      {revisi.length > 0 && <section className="grid gap-3"><div><h2 className="text-xl font-bold text-slate-950">Perlu Revisi</h2><p className="mt-1 text-sm text-slate-600">Lengkapi perbaikan yang diminta petugas agar proses dapat dilanjutkan.</p></div><div className="grid gap-3 sm:grid-cols-2">{revisi.map((item) => <Card key={`${item.key}-${item.id}`} className="flex min-w-0 flex-wrap items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="font-semibold">{item.label}</p><p className="break-all text-sm text-slate-600">{item.kode}</p></div><Link className="inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800" to={revisiPath(item.key, item.id)}>Perbaiki</Link></Card>)}</div></section>}
      <section className="grid gap-3"><h2 className="text-xl font-bold text-slate-950">Buat pengajuan baru</h2><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{modul.map((item) => <Link key={item.key} className="inline-flex min-h-11 items-center justify-start gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800" to={item.key === 'surat' ? '/app/surat/baru' : item.key === 'pengaduan' ? '/app/pengaduan/baru' : item.path}><item.icon aria-hidden="true" className="size-4" />{item.label}</Link>)}</div></section>
      {query.data.surat.length + query.data.pengaduan.length + query.data.bansos.length + query.data.aset.length === 0 && <EmptyState title="Selamat datang di layanan warga" description="Anda belum memiliki pengajuan. Pilih pintasan di atas untuk memulai." />}
    </>}
  </div>
}

export const routes: RouteObject[] = [
  { path: '/app', element: withShell(['warga'], <WargaDashboard />) },
]
