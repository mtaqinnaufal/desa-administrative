import { useState } from 'react'
import type { CSSProperties, FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Armchair,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  CookingPot,
  Dumbbell,
  FileText,
  HandHeart,
  MapPin,
  Package,
  PackageOpen,
  ScanLine,
  Search,
  ShieldCheck,
  Speaker,
  Tent,
  Timer,
} from 'lucide-react'
import { Alert, Badge, Button, Card, Input, Skeleton } from '@/components/ui'
import { BrandMark, TumpalRule, VillageSeal } from '@/components/brand'
import { EmptyState, ErrorState, PageHeader, StatusBadge, Timeline } from '@/components/workflow'
import { cn } from '@/components/ui/utils'
import { extractErrorMessage } from '@/lib/errors'
import { formatAngka, formatJam, formatPersen, formatTanggal } from '@/lib/format'
import { STATUS_LABEL } from '@/lib/status'
import type { JenisLayanan } from '@/types/domain'
import { fetchAsetPublik, fetchLayananPublik, fetchProgramPublik, fetchStatistikPublik, lacakPengajuan } from './data'

const MODUL_LABEL: Record<JenisLayanan, string> = { surat: 'Surat', pengaduan: 'Pengaduan', bansos: 'Bantuan sosial', aset: 'Peminjaman aset' }
const MODUL_ICON = { surat: FileText, pengaduan: ShieldCheck, bansos: HandHeart, aset: Package }
const MODUL_TINT = [
  'bg-plum-50 text-plum-700 group-hover:bg-plum-100',
  'bg-amber-50 text-amber-800 group-hover:bg-amber-100',
  'bg-hibiscus-50 text-hibiscus-700 group-hover:bg-hibiscus-100',
  'bg-sky-50 text-sky-800 group-hover:bg-sky-100',
]

function QueryError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorState message={extractErrorMessage(error)} onRetry={retry} />
}

function SectionHeading({ id, title, description, action }: { id?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <TumpalRule className="mb-3 h-1.5 w-12 text-hibiscus-500" />
        <h2 id={id} className="text-2xl font-bold tracking-[-0.03em] text-plum-950 sm:text-3xl">{title}</h2>
        {description && <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">{description}</p>}
      </div>
      {action}
    </div>
  )
}

function asetIcon(kategori: string) {
  if (kategori.includes('Tenda')) return Tent
  if (kategori.includes('Furnitur')) return Armchair
  if (kategori.includes('Elektronik')) return Speaker
  if (kategori.includes('Masak')) return CookingPot
  if (kategori.includes('Olahraga')) return Dumbbell
  return PackageOpen
}

function Hero({ subtitle }: { subtitle: string }) {
  return (
    <section className="hero-field relative overflow-hidden rounded-[1.75rem] px-5 pt-9 text-white sm:px-10 sm:pt-12 lg:px-14 lg:pt-14">
      <div aria-hidden="true" className="zoom-etch pointer-events-none absolute inset-0 opacity-50" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-32 -right-24 size-[26rem] rounded-full border border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute top-10 right-20 size-64 rounded-full bg-amber-400/20 blur-3xl" />

      <div className="relative grid gap-10 pb-10 lg:grid-cols-[1.06fr_0.94fr] lg:items-center lg:gap-8 lg:pb-14">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-amber-200 backdrop-blur-sm">
            <MapPin aria-hidden="true" className="size-3.5" />
            Desa Sumbermakmur · Sukamaju · Cendana
          </p>
          <h1 className="mt-5 font-display text-[2.45rem] leading-[0.97] font-extrabold tracking-[-0.038em] text-white sm:text-6xl lg:text-[4.15rem]">
            Layanan desa,{' '}
            <span className="relative inline-block text-amber-300">
              lebih dekat
              <span aria-hidden="true" className="absolute -bottom-1 left-0 h-2 w-full rounded-full bg-hibiscus-500/90" />
            </span>{' '}
            dan transparan.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-plum-100 sm:text-lg">{subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/masuk"
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-amber-400 px-5 text-sm font-bold text-plum-950 transition-[background-color,transform] duration-200 hover:bg-amber-300 active:scale-[0.97] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            >
              Ajukan layanan
              <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/lacak"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            >
              <Search aria-hidden="true" className="size-4" />
              Lacak pengajuan
            </Link>
          </div>
          <dl className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-sm text-plum-100">
            <div className="flex items-center gap-2">
              <BadgeCheck aria-hidden="true" className="size-4 shrink-0 text-amber-300" />
              <dt className="sr-only">Alur persetujuan</dt>
              <dd>Alur RT → RW → Pusat</dd>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-amber-300" />
              <dt className="sr-only">Privasi</dt>
              <dd>Data pribadi terlindungi</dd>
            </div>
            <div className="flex items-center gap-2">
              <Clock3 aria-hidden="true" className="size-4 shrink-0 text-amber-300" />
              <dt className="sr-only">SLA</dt>
              <dd>Target SLA jelas</dd>
            </div>
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-[22rem] sm:max-w-[25rem]" aria-hidden="true">
          <div className="absolute inset-x-8 top-10 bottom-6 rotate-[7deg] rounded-2xl border border-white/10 bg-hibiscus-500/25" />
          <div className="absolute inset-x-5 top-5 bottom-10 -rotate-[6deg] rounded-2xl border border-white/10 bg-plum-800/80" />
          <div
            className="animate-float relative mx-auto w-[88%] rounded-2xl border border-plum-100 bg-[#fffdf9] p-5 text-plum-950 shadow-[0_30px_70px_-28px_rgb(0_0_0/65%)] sm:p-6"
            style={{ '--tilt': '-2.5deg' } as CSSProperties}
          >
            <div className="flex items-center gap-2.5">
              <BrandMark className="size-8 rounded-lg" />
              <div className="min-w-0 leading-tight">
                <p className="text-[0.58rem] font-bold tracking-[0.14em] text-slate-500">PEMERINTAH DESA</p>
                <p className="font-display text-sm font-extrabold tracking-tight text-plum-900">SUMBERMAKMUR</p>
              </div>
              <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[0.6rem] font-bold text-amber-900">CONTOH</span>
            </div>
            <div className="mt-4 h-px bg-plum-100" />
            <p className="mt-4 font-display text-lg leading-tight font-bold text-plum-900">Surat Keterangan Domisili</p>
            <p className="mt-1 font-mono text-[0.62rem] text-slate-500">DS-SM/SKD/2026/0001</p>
            <dl className="mt-4 grid gap-2 text-[0.72rem]">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Pemohon</dt>
                <dd className="font-semibold">Budi Santoso</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Wilayah</dt>
                <dd className="font-semibold">RT 001 / RW 01</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Status</dt>
                <dd className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                  <CheckCircle2 className="size-3.5" /> Disetujui
                </dd>
              </div>
            </dl>
            <div className="mt-5 flex items-center gap-1.5">
              {['RT', 'RW', 'Pusat'].map((stage, index) => (
                <div key={stage} className="flex flex-1 items-center gap-1.5">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-plum-700 text-[0.55rem] font-bold text-white">{index + 1}</span>
                  <span className="text-[0.62rem] font-semibold text-slate-600">{stage}</span>
                  {index < 2 && <span className="h-px flex-1 bg-plum-200" />}
                </div>
              ))}
            </div>
            <div className="relative mt-4 min-h-9">
              <VillageSeal className="animate-stamp absolute -right-5 -bottom-3 w-28 text-plum-700 mix-blend-multiply sm:w-32" />
            </div>
          </div>
          <div className="absolute top-[18%] -left-2 rotate-[-5deg] rounded-full border border-amber-300/60 bg-amber-400 px-3 py-1.5 text-[0.68rem] font-bold text-plum-950 shadow-lg sm:-left-4">
            Lacak dengan kode resi
          </div>
        </div>
      </div>
      <TumpalRule className="relative -mx-5 h-2.5 text-amber-400 sm:-mx-10 lg:-mx-14" />
    </section>
  )
}

export function BerandaPublik() {
  const stats = useQuery({ queryKey: ['publik', 'statistik'], queryFn: fetchStatistikPublik })
  const programs = useQuery({ queryKey: ['publik', 'program'], queryFn: fetchProgramPublik })
  const assets = useQuery({ queryKey: ['publik', 'aset'], queryFn: fetchAsetPublik })
  const layanan = useQuery({ queryKey: ['publik', 'layanan'], queryFn: fetchLayananPublik })
  return (
    <div className="grid gap-14 sm:gap-16">
      <Hero
        subtitle="Informasi layanan, program bantuan, dan fasilitas Desa Sumbermakmur tersedia dalam satu portal. Pantau pengajuan kapan saja dengan kode resi."
      />

      <section aria-label="Ringkasan empat layanan">
        <SectionHeading
          id="layanan-title"
          title="Layanan untuk warga"
          description="Empat layanan yang dapat diajukan dan dipantau melalui portal desa."
          action={
            <Link
              to="/layanan"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-plum-200 bg-white px-4 text-sm font-semibold text-plum-800 transition-colors hover:border-plum-300 hover:bg-plum-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            >
              Pelajari semua layanan
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          }
        />
        {layanan.isPending ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Memuat layanan" aria-busy="true">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-44" />)}
          </div>
        ) : layanan.isError ? (
          <QueryError error={layanan.error} retry={() => void layanan.refetch()} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {layanan.data.layanan.map((item, index) => {
              const Icon = MODUL_ICON[item.kode]
              return (
                <Card key={item.kode} className="group p-5 transition-[border-color,transform] duration-300 ease-out hover:-translate-y-1 hover:border-plum-200">
                  <span className={cn('inline-flex size-11 items-center justify-center rounded-2xl transition-colors duration-300', MODUL_TINT[index % MODUL_TINT.length])}>
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-plum-950">{item.nama}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">{item.deskripsi}</p>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="statistik-title" className="overflow-hidden rounded-[1.75rem] bg-plum-900 text-white">
        <div className="grid lg:grid-cols-[1.15fr_0.85fr]">
          <div className="relative p-6 sm:p-8 lg:p-10">
            <div aria-hidden="true" className="zoom-etch pointer-events-none absolute inset-0 opacity-40" />
            <div className="relative">
              <TumpalRule className="mb-4 h-1.5 w-12 text-amber-400" />
              <h2 id="statistik-title" className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                Ringkasan layanan
              </h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-plum-200">Statistik agregat, tanpa identitas pribadi.</p>

              {stats.isPending ? (
                <div className="mt-7 grid gap-4" aria-label="Memuat statistik" aria-busy="true">
                  <div className="grid gap-4 sm:grid-cols-3">
                    {Array.from({ length: 3 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/10" />)}
                  </div>
                  <div className="h-28 animate-pulse rounded-2xl bg-white/10" />
                </div>
              ) : stats.isError ? (
                <div className="mt-6 rounded-2xl bg-paper p-4 text-slate-900">
                  <QueryError error={stats.error} retry={() => void stats.refetch()} />
                </div>
              ) : (
                <>
                  <dl className="mt-7 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-plum-200">Total pengajuan</dt>
                      <dd className="mt-1.5 font-display text-4xl font-extrabold tabular-nums tracking-tight text-white">{formatAngka(stats.data.total)}</dd>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-plum-200">
                        <Timer aria-hidden="true" className="size-3.5 text-amber-300" /> Rata-rata proses
                      </dt>
                      <dd className="mt-1.5 font-display text-3xl font-extrabold tabular-nums tracking-tight text-white">{formatJam(stats.data.rata_rata_jam)}</dd>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-plum-200">
                        <CheckCircle2 aria-hidden="true" className="size-3.5 text-amber-300" /> Tingkat persetujuan
                      </dt>
                      <dd className="mt-1.5 font-display text-3xl font-extrabold tabular-nums tracking-tight text-white">{formatPersen(stats.data.tingkat_persetujuan)}</dd>
                    </div>
                  </dl>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {(Object.keys(MODUL_LABEL) as JenisLayanan[]).map((key, index) => (
                      <div key={key} className="animate-rise rounded-2xl border border-white/10 p-4" style={{ '--delay': `${index * 70}ms` } as CSSProperties}>
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-semibold text-plum-100">{MODUL_LABEL[key]} · selesai</p>
                          <p className="font-display text-2xl font-bold tabular-nums text-amber-300">{formatAngka(stats.data.per_modul[key].final_sukses)}</p>
                        </div>
                        <p className="mt-1 text-xs text-plum-200">{formatAngka(stats.data.per_modul[key].total)} pengajuan</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="border-t border-white/10 bg-plum-950/45 p-6 sm:p-8 lg:border-t-0 lg:border-l lg:p-10">
            <h3 className="text-base font-bold text-white">Pengaduan menurut kategori</h3>
            {stats.isPending ? (
              <div className="mt-5 grid gap-3" aria-hidden="true">
                {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-white/10" />)}
              </div>
            ) : stats.isError ? (
              <p className="mt-4 text-sm text-plum-200">Ringkasan kategori belum dapat ditampilkan.</p>
            ) : (
              <ul className="mt-5 grid gap-4">
                {stats.data.pengaduan_per_kategori.map((item, index) => {
                  const percent = item.total > 0 ? Math.round((item.selesai / item.total) * 100) : 0
                  return (
                    <li key={item.kategori}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-semibold text-plum-50">{item.kategori}</p>
                        <p className="text-xs tabular-nums text-plum-200">{formatAngka(item.selesai)} / {formatAngka(item.total)} selesai</p>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="animate-bar h-full rounded-full bg-amber-400"
                          style={{ width: `${percent}%`, '--delay': `${index * 70 + 150}ms` } as CSSProperties}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="program-title">
        <SectionHeading
          id="program-title"
          title="Program bantuan sosial"
          description="Status program dan kuota terbaru."
          action={
            <Link
              to="/bansos"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-plum-200 bg-white px-4 text-sm font-semibold text-plum-800 transition-colors hover:border-plum-300 hover:bg-plum-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            >
              Semua program
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          }
        />
        {programs.isPending ? (
          <div className="grid gap-4 md:grid-cols-2" aria-label="Memuat program bantuan" aria-busy="true">
            {Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-48" />)}
          </div>
        ) : programs.isError ? (
          <QueryError error={programs.error} retry={() => void programs.refetch()} />
        ) : programs.data.length === 0 ? (
          <EmptyState title="Belum ada program" description="Informasi program bantuan akan ditampilkan di sini." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {programs.data.slice(0, 4).map((p) => (
              <Card key={p.id} className="flex flex-col gap-4 p-5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-plum-200 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone={p.dibuka ? 'green' : 'neutral'}>{p.dibuka ? 'Pendaftaran dibuka' : 'Pendaftaran ditutup'}</Badge>
                  <span className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">{p.kategori}</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-plum-950">{p.nama}</h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{p.deskripsi}</p>
                </div>
                <div className="mt-auto">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-slate-600">Kuota terisi</span>
                    <span className="font-semibold tabular-nums text-plum-900">{formatAngka(p.terisi)} / {formatAngka(p.kuota)}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-plum-100">
                    <div className="animate-bar h-full rounded-full bg-hibiscus-500" style={{ width: `${p.kuota > 0 ? Math.min(100, Math.round((p.terisi / p.kuota) * 100)) : 0}%` }} />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="aset-title">
        <SectionHeading
          id="aset-title"
          title="Katalog aset desa"
          description="Peralatan dan fasilitas yang tersedia untuk dipinjam warga."
          action={
            <Link
              to="/aset"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-plum-200 bg-white px-4 text-sm font-semibold text-plum-800 transition-colors hover:border-plum-300 hover:bg-plum-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            >
              Lihat katalog aset
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          }
        />
        {assets.isPending ? (
          <Skeleton className="h-44" aria-label="Memuat katalog aset" aria-busy="true" />
        ) : assets.isError ? (
          <QueryError error={assets.error} retry={() => void assets.refetch()} />
        ) : assets.data.length === 0 ? (
          <EmptyState title="Belum ada aset aktif" description="Katalog akan diperbarui saat aset tersedia." />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-plum-100 bg-white">
            {assets.data.slice(0, 3).map((asset, index) => {
              const Icon = asetIcon(asset.kategori)
              return (
                <article
                  key={asset.id}
                  className={cn('group grid gap-4 p-5 transition-colors hover:bg-plum-50/50 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center', index > 0 && 'border-t border-plum-100')}
                >
                  <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-900">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-plum-600">{asset.kategori}</p>
                    <h3 className="mt-1 text-lg font-bold text-plum-950">{asset.nama}</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{asset.deskripsi}</p>
                  </div>
                  <dl className="flex items-center gap-5 sm:justify-end">
                    <div>
                      <dt className="text-xs text-slate-500">Stok total</dt>
                      <dd className="mt-0.5 font-display text-2xl font-bold tabular-nums text-plum-950">{formatAngka(asset.stok_total)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Kondisi</dt>
                      <dd className="mt-1 text-sm font-semibold text-plum-900">{asset.kondisi}</dd>
                    </div>
                  </dl>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <Alert tone="info" title="Data simulasi">
        Portal ini menggunakan data fiktif untuk simulasi layanan Desa Sumbermakmur.
      </Alert>
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-40" />)}
    </div>
  )
}

export function LayananPublikPage() {
  const query = useQuery({ queryKey: ['publik', 'layanan'], queryFn: fetchLayananPublik })
  if (query.isPending) return <div className="grid gap-6"><Skeleton className="h-24" /><PageSkeleton /></div>
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />
  const { data } = query
  return (
    <div className="grid gap-12">
      <PageHeader
        title="Informasi layanan"
        description={`${data.desa.nama}, Kec. ${data.desa.kecamatan}, Kab. ${data.desa.kabupaten}`}
      />

      <section aria-label="Jenis layanan">
        <div className="grid gap-4 sm:grid-cols-2">
          {data.layanan.map((item, index) => {
            const Icon = MODUL_ICON[item.kode]
            return (
              <Card key={item.kode} className="group grid grid-cols-[auto_minmax(0,1fr)] gap-4 p-5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-plum-200 sm:p-6">
                <span className={cn('inline-flex size-12 items-center justify-center rounded-2xl', MODUL_TINT[index % MODUL_TINT.length])}>
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <h2 className="text-xl font-bold text-plum-950">{item.nama}</h2>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">{item.deskripsi}</p>
                </div>
              </Card>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="jenis-surat-title">
        <SectionHeading
          id="jenis-surat-title"
          title="Jenis surat dan persyaratan"
          description="Siapkan dokumen yang diperlukan sebelum mengajukan."
        />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.jenis_surat.map((surat) => (
            <Card key={surat.kode} className="flex flex-col p-5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-plum-200">
              <span className="w-fit rounded-full border border-plum-200 bg-plum-50 px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-plum-800">
                {surat.kode}
              </span>
              <h3 className="mt-3 text-lg font-bold text-plum-950">{surat.nama}</h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">{surat.deskripsi}</p>
              <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Persyaratan</p>
              <ul className="mt-2 grid gap-2 text-sm text-slate-700">
                {surat.persyaratan.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="alur-title">
        <Card className="overflow-hidden p-0">
          <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <TumpalRule className="mb-3 h-1.5 w-12 text-amber-500" />
              <h2 id="alur-title" className="text-2xl font-bold text-plum-950 sm:text-3xl">Alur persetujuan</h2>
              <ol className="mt-5 grid gap-3 sm:grid-cols-3">
                {['Verifikasi Admin RT', 'Verifikasi Admin RW', 'Keputusan Admin Pusat'].map((step, i) => (
                  <li key={step} className="rounded-2xl border border-plum-100 bg-plum-50/60 p-4">
                    <span className="inline-flex size-7 items-center justify-center rounded-full bg-plum-700 font-display text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <p className="mt-2.5 text-sm font-semibold text-plum-950">{step}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-sm leading-6 text-amber-950">
                <Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>Target waktu: RT {data.sla.rt} jam, RW {data.sla.rw} jam, Admin Pusat {data.sla.pusat} jam.</span>
              </p>
            </div>
            <Link
              to="/masuk"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-teal-700 px-5 text-sm font-semibold text-white transition-[background-color,transform] hover:bg-teal-800 active:scale-[0.97] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800 lg:self-start"
            >
              Masuk untuk mengajukan layanan
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </Card>
      </section>
    </div>
  )
}

export function BansosPublikPage() {
  const query = useQuery({ queryKey: ['publik', 'program'], queryFn: fetchProgramPublik })
  if (query.isPending) return <div className="grid gap-6"><Skeleton className="h-24" /><div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div></div>
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />
  return (
    <div className="grid gap-8">
      <PageHeader title="Program bantuan sosial" description="Lihat jadwal, persyaratan, dan kuota program bantuan." />
      {query.data.length === 0 ? (
        <EmptyState title="Belum ada program bantuan" description="Program baru akan muncul di halaman ini." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {query.data.map((p) => (
            <Card key={p.id} className="flex flex-col p-5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-plum-200 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone={p.dibuka ? 'green' : 'neutral'}>{p.dibuka ? 'Dibuka' : 'Ditutup'}</Badge>
                <Badge tone="blue">{p.kategori}</Badge>
              </div>
              <h2 className="mt-3 text-xl font-bold text-plum-950">{p.nama}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{p.deskripsi}</p>
              <dl className="mt-5 grid grid-cols-2 gap-4 rounded-2xl border border-plum-100 bg-plum-50/50 p-4 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Periode</dt>
                  <dd className="mt-1 font-medium text-plum-950">{formatTanggal(p.periode_mulai)} - {formatTanggal(p.periode_selesai)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Kuota terisi</dt>
                  <dd className="mt-1 font-semibold tabular-nums text-plum-950">{formatAngka(p.terisi)} / {formatAngka(p.kuota)}</dd>
                </div>
              </dl>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-plum-100">
                <div className="animate-bar h-full rounded-full bg-hibiscus-500" style={{ width: `${p.kuota > 0 ? Math.min(100, Math.round((p.terisi / p.kuota) * 100)) : 0}%` }} />
              </div>
              <h3 className="mt-5 text-sm font-bold uppercase tracking-[0.1em] text-slate-500">Persyaratan</h3>
              <ul className="mt-2.5 grid gap-2 text-sm text-slate-700">
                {p.syarat.map((s) => (
                  <li key={s} className="flex items-start gap-2">
                    <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/masuk"
                className="mt-6 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-teal-700 px-5 text-sm font-semibold text-white transition-[background-color,transform] hover:bg-teal-800 active:scale-[0.97] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
              >
                {p.dibuka ? 'Masuk untuk mendaftar' : 'Masuk ke portal warga'}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export function AsetPublikPage() {
  const query = useQuery({ queryKey: ['publik', 'aset'], queryFn: fetchAsetPublik })
  if (query.isPending) return <div className="grid gap-6"><Skeleton className="h-24" /><PageSkeleton /></div>
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />
  return (
    <div className="grid gap-8">
      <PageHeader
        title="Katalog aset desa"
        description="Informasi ketersediaan aset Desa Sumbermakmur. Data peminjam tidak ditampilkan."
      />
      {query.data.length === 0 ? (
        <EmptyState title="Belum ada aset tersedia" description="Katalog aset aktif akan ditampilkan di sini." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {query.data.map((aset, index) => {
            const Icon = asetIcon(aset.kategori)
            return (
              <Card key={aset.id} className="group flex flex-col p-5 transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-plum-200">
                <div className="flex items-start justify-between gap-3">
                  <span className={cn('inline-flex size-11 items-center justify-center rounded-2xl', MODUL_TINT[index % MODUL_TINT.length])}>
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <Badge tone="blue">{aset.kategori}</Badge>
                </div>
                <h2 className="mt-4 text-lg font-bold text-plum-950">{aset.nama}</h2>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">{aset.deskripsi}</p>
                <dl className="mt-auto grid grid-cols-2 gap-3 border-t border-plum-100 pt-4 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Stok total</dt>
                    <dd className="mt-0.5 font-display text-2xl font-bold tabular-nums text-plum-950">{formatAngka(aset.stok_total)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Kondisi</dt>
                    <dd className="mt-1 font-semibold text-plum-900">{aset.kondisi}</dd>
                  </div>
                </dl>
              </Card>
            )
          })}
        </div>
      )}
      <Link
        to="/masuk"
        className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-teal-700 px-5 text-sm font-semibold text-white transition-[background-color,transform] hover:bg-teal-800 active:scale-[0.97] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
      >
        Masuk untuk mengajukan peminjaman
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  )
}

const RECEIPT_PATTERN = /^LDS-(SRT|ADU|BNS|ASET)-\d{4}-[A-HJ-NP-Z2-9]{6}$/

function TrackResult({ code }: { code: string }) {
  const query = useQuery({ queryKey: ['publik', 'lacak', code], queryFn: () => lacakPengajuan(code), retry: false })
  if (query.isPending) return <Skeleton className="h-52" aria-label="Memuat pelacakan" aria-busy="true" />
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />
  if (!query.data.ditemukan || !query.data.jenis_layanan || !query.data.status) {
    return (
      <Alert tone="info" title="Pengajuan tidak ditemukan">
        Kode belum dapat ditemukan. Periksa kembali kode resi Anda.
      </Alert>
    )
  }
  const items = (query.data.linimasa ?? []).map((item, i) => ({ key: `${item.waktu}-${i}`, waktu: item.waktu, aksi: item.aksi, tahap: item.tahap }))
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-plum-200 bg-plum-50/60 p-5 sm:p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-plum-600">{MODUL_LABEL[query.data.jenis_layanan]}</p>
          <h2 className="mt-1 break-all font-mono text-lg font-bold tracking-wide text-plum-950 sm:text-xl">{query.data.kode_resi}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={query.data.status} jenis={query.data.jenis_layanan} />
          <span className="text-sm text-slate-600">{STATUS_LABEL[query.data.status]}</span>
        </div>
      </div>
      <div className="p-5 sm:p-6">
        <h3 className="mb-4 font-bold text-plum-950">Linimasa pengajuan</h3>
        <Timeline items={items} showActor={false} showNotes={false} />
      </div>
    </Card>
  )
}

export function LacakPublikPage() {
  const { kode } = useParams()
  const navigate = useNavigate()
  const [value, setValue] = useState(kode ?? '')
  const [error, setError] = useState('')
  const [searchedCode, setSearchedCode] = useState<string | null>(null)
  const normalized = kode?.trim().toUpperCase()
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next = value.trim().toUpperCase()
    if (!RECEIPT_PATTERN.test(next)) { setError('Format kode resi belum sesuai. Periksa kode dan coba lagi.'); return }
    setError('')
    setSearchedCode(next)
    navigate(`/lacak/${encodeURIComponent(next)}`)
  }
  const codeForQuery = normalized && normalized === searchedCode ? normalized : null
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <PageHeader
        title="Lacak pengajuan"
        description="Masukkan kode resi untuk melihat status dan linimasa tanpa informasi pribadi."
      />
      <Card className="relative overflow-hidden p-5 sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 size-36 rounded-full bg-amber-100/70" />
        <form onSubmit={onSubmit} noValidate className="relative">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-plum-50 text-plum-700">
              <ScanLine aria-hidden="true" className="size-5" />
            </span>
            <div>
              <label htmlFor="kode-resi" className="block font-display text-lg font-bold text-plum-950">Kode resi</label>
              <p id="kode-hint" className="mt-0.5 text-sm text-slate-600">Format: LDS-SRT-YYMM-XXXXXX (berlaku juga untuk ADU, BNS, dan ASET).</p>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Input
              id="kode-resi"
              className="font-mono uppercase tracking-wide sm:min-h-12"
              value={value}
              onChange={(e) => { setValue(e.target.value.toUpperCase()); if (error) setError('') }}
              placeholder="LDS-SRT-2612-ABC234"
              aria-describedby={error ? 'kode-hint kode-error' : 'kode-hint'}
              invalid={Boolean(error)}
              autoCapitalize="characters"
              autoComplete="off"
            />
            <Button type="submit" size="lg" className="shrink-0">
              <Search aria-hidden="true" className="size-4" />
              Lacak
            </Button>
          </div>
          {error && <p id="kode-error" className="mt-2 text-sm font-medium text-red-800" role="alert">{error}</p>}
        </form>
      </Card>
      {codeForQuery && <TrackResult key={codeForQuery} code={codeForQuery} />}
      {normalized && !RECEIPT_PATTERN.test(normalized) && (
        <Alert tone="info" title="Kode resi belum sesuai">
          Periksa format kode resi. Jika masih belum ditemukan, pastikan kode yang dimasukkan benar.
        </Alert>
      )}
      <p className="text-sm text-slate-600">
        Butuh mengajukan layanan?{' '}
        <Link className="font-semibold text-plum-800 underline decoration-plum-300 underline-offset-4 hover:text-plum-950" to="/masuk">
          Masuk ke portal warga
        </Link>
        .
      </p>
    </div>
  )
}
