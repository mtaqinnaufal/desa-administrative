import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import type { BansosPendaftaran, PeminjamanAset, Pengaduan, SuratPengajuan } from '@/types/domain'
import { Card, Skeleton } from '@/components/ui'
import { cn } from '@/components/ui/utils'
import { EmptyState, ErrorState, PageHeader } from '@/components/workflow'
import { withShell } from '@/app/guards'
import { useAuth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'
import { AppIcon } from '@/components/icons'

interface DashboardData {
  surat: SuratPengajuan[]
  pengaduan: Pengaduan[]
  bansos: BansosPendaftaran[]
  aset: PeminjamanAset[]
}

const modul = [
  { key: 'surat', label: 'Surat', path: '/app/surat', icon: 'document', tint: 'bg-plum-50 text-plum-700' },
  { key: 'pengaduan', label: 'Pengaduan', path: '/app/pengaduan', icon: 'megaphone', tint: 'bg-amber-50 text-amber-800' },
  { key: 'bansos', label: 'Bansos', path: '/app/bansos', icon: 'heart-hands', tint: 'bg-hibiscus-50 text-hibiscus-700' },
  { key: 'aset', label: 'Peminjaman aset', path: '/app/aset', icon: 'package', tint: 'bg-sky-50 text-sky-800' },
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
  return (
    <div className="grid gap-8">
      <PageHeader
        title={`Selamat datang, ${profile?.nama_lengkap ?? 'Warga'}`}
        description={`Ringkasan layanan Anda${profile?.rt?.kode ? ` · ${profile.rt.kode}` : ''}${profile?.rw?.kode ? ` / ${profile.rw.kode}` : ''}.`}
      />

      {query.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Memuat ringkasan" aria-busy="true">
          {modul.map((item) => <Skeleton key={item.key} className="h-44" />)}
        </div>
      ) : query.isError ? (
        <ErrorState title="Ringkasan belum dapat dimuat" message="Pengajuan Anda tetap aman. Coba muat kembali." onRetry={() => void query.refetch()} />
      ) : (
        <>
          <section className="grid gap-3" aria-labelledby="buat-baru-title">
            <h2 id="buat-baru-title" className="text-2xl font-bold text-plum-950">Buat pengajuan baru</h2>
            <div className="quick-actions grid grid-cols-2 gap-3 lg:grid-cols-4">
              {modul.map((item) => (
                <Link
                  key={item.key}
                  className="group inline-flex min-h-20 items-center gap-3 rounded-2xl border border-plum-200 bg-white px-4 text-base font-bold text-plum-900 transition-[border-color,background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-plum-300 hover:bg-plum-50/50 hover:shadow-[var(--shadow-float)] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                  to={item.key === 'surat' ? '/app/surat/baru' : item.key === 'pengaduan' ? '/app/pengaduan/baru' : item.path}
                >
                  <span className={cn('inline-flex size-11 items-center justify-center rounded-full', item.tint)}>
                    <AppIcon name={item.icon} aria-hidden="true" className="size-5" />
                  </span>
                  <span className="flex-1">{item.label}</span>
                  <span className="inline-flex size-8 items-center justify-center rounded-lg border border-plum-200 text-plum-700 transition-colors group-hover:border-plum-700 group-hover:bg-plum-700 group-hover:text-white">
                    {item.key === 'surat' || item.key === 'pengaduan' ? <AppIcon name="plus" aria-hidden="true" className="size-4" /> : <AppIcon name="arrow-up-right" aria-hidden="true" className="size-4" />}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {revisi.length > 0 && (
            <section className="grid gap-3" aria-labelledby="revisi-title">
              <div>
                <h2 id="revisi-title" className="flex items-center gap-2 text-2xl font-bold text-plum-950">
                  <AppIcon name="alert" aria-hidden="true" className="size-5 text-amber-600" />
                  Perlu Revisi
                </h2>
                <p className="mt-1 text-sm text-slate-600">Lengkapi perbaikan yang diminta petugas agar proses dapat dilanjutkan.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {revisi.map((item) => (
                  <Card key={`${item.key}-${item.id}`} className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-amber-200 bg-amber-50/50 p-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-plum-950">{item.label}</p>
                      <p className="break-all font-mono text-xs text-slate-600">{item.kode}</p>
                    </div>
                    <Link
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition-[background-color,transform] hover:bg-teal-800 active:scale-[0.97] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                      to={revisiPath(item.key, item.id)}
                    >
                      Perbaiki
                      <AppIcon name="arrow-right" aria-hidden="true" className="size-4" />
                    </Link>
                  </Card>
                ))}
              </div>
            </section>
          )}

          <h2 className="text-2xl font-bold text-plum-950">Pengajuan saya</h2>
          <section className="-mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan pengajuan">
            {modul.map((item, index) => {
              const rows = query.data[item.key]
              const menunggu = rows.filter((row) => row.status.startsWith('menunggu_')).length
              const butuhRevisi = rows.filter((row) => row.status === 'revisi').length
              const selesai = rows.filter((row) => statusSelesai(item.key, row.status)).length
              return (
                <Card
                  key={item.key}
                  style={{ '--delay': `${index * 60}ms` } as CSSProperties}
                  className="animate-rise group flex flex-col gap-4 transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-plum-200"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-plum-950">{item.label}</h2>
                    <span className={cn('inline-flex size-10 items-center justify-center rounded-full transition-transform duration-300 group-hover:-rotate-6', item.tint)}>
                      <AppIcon name={item.icon} className="size-5" />
                    </span>
                  </div>
                  <p className="font-display text-4xl font-extrabold leading-none tabular-nums tracking-tight text-plum-950">{rows.length}</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />{menunggu} menunggu</span>
                    <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-1.5 rounded-full bg-hibiscus-500" />{butuhRevisi} revisi</span>
                    <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-600" />{selesai} selesai</span>
                  </div>
                  <Link
                    className="mt-auto inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-plum-800 transition-colors hover:text-plum-950 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                    to={item.path}
                  >
                    Lihat pengajuan <AppIcon name="arrow-right" aria-hidden="true" className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </Card>
              )
            })}
          </section>

          {query.data.surat.length + query.data.pengaduan.length + query.data.bansos.length + query.data.aset.length === 0 && (
            <EmptyState title="Selamat datang di layanan warga" description="Anda belum memiliki pengajuan. Pilih pintasan di atas untuk memulai." />
          )}
        </>
      )}
    </div>
  )
}

export const routes: RouteObject[] = [
  { path: '/app', element: withShell(['warga'], <WargaDashboard />) },
]
