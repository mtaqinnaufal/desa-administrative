import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  HandHeart,
  Hourglass,
  Layers,
  MessageSquareWarning,
  Package,
  Percent,
  RefreshCw,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Card } from '@/components/ui'
import { ErrorState, PageHeader, StatCard } from '@/components/workflow'
import { extractErrorMessage } from '@/lib/errors'
import { formatAngka, formatJam, formatPersen } from '@/lib/format'
import { fetchStatistikDasbor } from '../api'
import { AktivitasList } from '../components/AktivitasList'
import { BebanKerjaSection } from '../components/BebanKerjaSection'
import { DasborSkeleton } from '../components/DasborSkeleton'
import { DistribusiChart } from '../components/DistribusiChart'
import { TerlambatList } from '../components/TerlambatList'
import { TrenChart } from '../components/TrenChart'
import { LAYANAN_LABEL, LAYANAN_ORDER, LAYANAN_SINGKAT } from '../utils'

const PINTASAN = [
  { to: '/pusat/antrean', label: 'Antrean Pusat', desc: 'Semua pengajuan menunggu keputusan', icon: ClipboardCheck },
  { to: '/pusat/surat', label: 'Kelola Surat', desc: 'Daftar & filter pengajuan surat', icon: FileText },
  { to: '/pusat/pengaduan', label: 'Pengaduan', desc: 'Daftar aduan & tindak lanjut', icon: MessageSquareWarning },
  { to: '/pusat/bansos', label: 'Program Bansos', desc: 'Kelola program & pendaftar', icon: HandHeart },
  { to: '/pusat/aset', label: 'Katalog Aset', desc: 'Stok aset & peminjaman', icon: Package },
] as const

export function DasborPusatPage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['statistik-dasbor'],
    queryFn: fetchStatistikDasbor,
  })

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Dasbor Admin Pusat"
        description="Analitik seluruh layanan Desa Sumbermakmur, beban kerja wilayah RT/RW, dan pemantauan SLA aktif."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={isFetching && !isLoading}
            onClick={() => refetch()}
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            Muat ulang
          </Button>
        }
      />

      {/* Pintasan cepat */}
      <nav aria-label="Pintasan kelola layanan Admin Pusat">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {PINTASAN.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-teal-600 hover:bg-teal-50/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800 group-hover:bg-teal-100"
                >
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-slate-900 group-hover:text-teal-900">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-600">{item.desc}</span>
                </span>
              </Link>
            )
          })}
        </div>
      </nav>

      {isLoading ? (
        <DasborSkeleton />
      ) : isError || !data ? (
        <ErrorState
          title="Gagal memuat dasbor analitik"
          message={extractErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : (
        <>
          {/* Kartu KPI utama */}
          <section aria-labelledby="kpi-utama-heading" className="grid gap-3">
            <h2 id="kpi-utama-heading" className="sr-only">
              Indikator Kinerja Utama
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard
                label="Total Pengajuan"
                value={formatAngka(data.kpi.total)}
                hint={LAYANAN_ORDER.map(
                  (j) => `${LAYANAN_SINGKAT[j]} ${formatAngka(data.kpi.per_modul[j]?.total ?? 0)}`,
                ).join(' · ')}
                icon={<Layers className="size-5" />}
                tone="blue"
              />
              <StatCard
                label="Menunggu Tahap Pusat"
                value={formatAngka(data.kpi.menunggu_pusat)}
                hint={LAYANAN_ORDER.map(
                  (j) =>
                    `${LAYANAN_SINGKAT[j]} ${formatAngka(data.kpi.per_modul[j]?.menunggu_pusat ?? 0)}`,
                ).join(' · ')}
                icon={<Hourglass className="size-5" />}
                tone={data.kpi.menunggu_pusat > 0 ? 'amber' : 'neutral'}
              />
              <StatCard
                label="Terlambat Aktif"
                value={formatAngka(data.kpi.terlambat_aktif)}
                hint="Pengajuan aktif melewati batas SLA tahap"
                icon={<AlertTriangle className="size-5" />}
                tone={data.kpi.terlambat_aktif > 0 ? 'red' : 'green'}
              />
              <StatCard
                label="Selesai (Final Sukses)"
                value={formatAngka(data.kpi.selesai)}
                hint="Disetujui, selesai, tersalurkan, atau siklus aset aktif/kembali"
                icon={<CheckCircle2 className="size-5" />}
                tone="green"
              />
              <StatCard
                label="Rata-rata Waktu Proses"
                value={formatJam(data.kpi.rata_rata_jam)}
                hint="Dari diajukan hingga keputusan akhir"
                icon={<Clock className="size-5" />}
                tone="neutral"
              />
              <StatCard
                label="Tingkat Persetujuan"
                value={formatPersen(data.kpi.tingkat_persetujuan)}
                hint="Final sukses dibanding total keputusan (tanpa batal)"
                icon={<Percent className="size-5" />}
                tone="blue"
              />
            </div>
          </section>

          {/* Ringkasan per modul */}
          <section aria-labelledby="ringkasan-modul-heading" className="grid gap-3">
            <h2 id="ringkasan-modul-heading" className="text-base font-bold text-slate-900">
              Ringkasan per Modul
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {LAYANAN_ORDER.map((jenis) => {
                const mod = data.kpi.per_modul[jenis] ?? {
                  total: 0,
                  menunggu_pusat: 0,
                  terlambat: 0,
                  selesai: 0,
                }
                return (
                  <Card key={jenis} className="flex flex-col justify-between gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{LAYANAN_LABEL[jenis]}</h3>
                      <Link
                        to={`/pusat/${jenis}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                      >
                        Buka
                        <ArrowRight aria-hidden="true" className="size-3.5" />
                      </Link>
                    </div>
                    <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                      <div>
                        <dt className="text-slate-500">Total</dt>
                        <dd className="font-bold tabular-nums text-slate-900">
                          {formatAngka(mod.total)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Menunggu Pusat</dt>
                        <dd className="font-bold tabular-nums text-amber-800">
                          {formatAngka(mod.menunggu_pusat)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Terlambat</dt>
                        <dd className="font-bold tabular-nums text-red-800">
                          {formatAngka(mod.terlambat)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Selesai</dt>
                        <dd className="font-bold tabular-nums text-emerald-800">
                          {formatAngka(mod.selesai)}
                        </dd>
                      </div>
                    </dl>
                  </Card>
                )
              })}
            </div>
          </section>

          {/* Grafik analitik */}
          <section aria-labelledby="grafik-analitik-heading" className="grid gap-4 lg:grid-cols-2">
            <h2 id="grafik-analitik-heading" className="sr-only">
              Grafik Tren dan Distribusi Status
            </h2>
            <TrenChart data={data.tren_30_hari} />
            <DistribusiChart data={data.distribusi_status} />
          </section>

          {/* Beban kerja per RT/RW */}
          <BebanKerjaSection data={data.beban_kerja} terlambatAktif={data.terlambat_aktif} />

          {/* Pengajuan terlambat & aktivitas terbaru */}
          <section aria-labelledby="pemantauan-aktif-heading" className="grid gap-4 lg:grid-cols-2">
            <h2 id="pemantauan-aktif-heading" className="sr-only">
              Pemantauan Pengajuan Terlambat dan Aktivitas Terbaru
            </h2>
            <TerlambatList items={data.terlambat_aktif} />
            <AktivitasList items={data.aktivitas_terbaru} />
          </section>
        </>
      )}
    </div>
  )
}
