import { Badge, Card } from '@/components/ui'
import { AppIcon } from '@/components/icons'
import { EmptyState } from '@/components/workflow'
import { formatAngka, formatJam } from '@/lib/format'
import type { BebanKerjaWilayah, PengajuanTerlambat } from '../types'
import { enrichBebanKerja, type WilayahStatus } from '../utils'

interface BebanKerjaSectionProps {
  data: BebanKerjaWilayah[]
  terlambatAktif: PengajuanTerlambat[]
}

function StatusWilayahBadge({
  status,
  alasan,
}: {
  status: WilayahStatus
  alasan: string | null
}) {
  if (status === 'tinggi') {
    return (
      <Badge tone="red">
        <AppIcon name="alert" aria-hidden="true" className="size-3.5" />
        <span>Tinggi · {alasan}</span>
      </Badge>
    )
  }
  if (status === 'perhatian') {
    return (
      <Badge tone="amber">
        <AppIcon name="clock" aria-hidden="true" className="size-3.5" />
        <span>Perhatian · {alasan}</span>
      </Badge>
    )
  }
  return (
    <Badge tone="green">
      <AppIcon name="check-circle" aria-hidden="true" className="size-3.5" />
      <span>Normal</span>
    </Badge>
  )
}

export function BebanKerjaSection({ data, terlambatAktif }: BebanKerjaSectionProps) {
  const rows = enrichBebanKerja(data, terlambatAktif)

  return (
    <Card className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">Beban Kerja per RT/RW</h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Total pengajuan per wilayah, antrean yang sedang menunggu di tahap wilayah tersebut, dan rata-rata waktu respons admin.
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="Data wilayah belum tersedia"
          description="Belum ada data beban kerja RT/RW yang tercatat."
        />
      ) : (
        <>
          {/* Tampilan tabel untuk tablet/desktop */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <th className="py-2.5 pr-4">Wilayah</th>
                  <th className="py-2.5 pr-4">Induk</th>
                  <th className="py-2.5 pr-4 text-right">Total Pengajuan</th>
                  <th className="py-2.5 pr-4 text-right">Menunggu Tahap Ini</th>
                  <th className="py-2.5 pr-4 text-right">Rata-rata Respons</th>
                  <th className="py-2.5">Status Beban</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr
                    key={`${row.tipe}-${row.kode}`}
                    className={
                      row.status_beban === 'tinggi'
                        ? 'bg-red-50/50'
                        : row.status_beban === 'perhatian'
                          ? 'bg-amber-50/40'
                          : undefined
                    }
                  >
                    <td className="py-3 pr-4 font-semibold text-slate-900">
                      {row.nama}{' '}
                      <span className="ml-1 text-xs font-normal uppercase text-slate-500">
                        ({row.tipe})
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{row.rw_kode}</td>
                    <td className="py-3 pr-4 text-right font-medium tabular-nums text-slate-900">
                      {formatAngka(row.total)}
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold tabular-nums text-slate-900">
                      {formatAngka(row.menunggu)}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-slate-700">
                      {formatJam(row.rata_rata_respons_jam)}
                    </td>
                    <td className="py-3">
                      <StatusWilayahBadge status={row.status_beban} alasan={row.alasan_sorot} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tampilan kartu untuk seluler (360px) */}
          <div className="grid gap-3 md:hidden">
            {rows.map((row) => (
              <div
                key={`${row.tipe}-${row.kode}`}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{row.nama}</p>
                    <p className="text-xs text-slate-600">
                      {row.tipe.toUpperCase()} · {row.rw_kode}
                    </p>
                  </div>
                  <StatusWilayahBadge status={row.status_beban} alasan={row.alasan_sorot} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-200 pt-2.5 text-xs">
                  <div>
                    <dt className="text-slate-500">Total</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-slate-900">
                      {formatAngka(row.total)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Menunggu</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-slate-900">
                      {formatAngka(row.menunggu)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Respons</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-slate-900">
                      {formatJam(row.rata_rata_respons_jam)}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  )
}
