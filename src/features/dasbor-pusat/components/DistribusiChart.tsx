import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card } from '@/components/ui'
import { EmptyState } from '@/components/workflow'
import { formatAngka } from '@/lib/format'
import { statusLabel } from '@/lib/status'
import type { DistribusiStatus } from '../types'
import { buildDistribusiChartData, LAYANAN_LABEL } from '../utils'

interface DistribusiChartProps {
  data: DistribusiStatus[]
}

export function DistribusiChart({ data }: DistribusiChartProps) {
  const chartData = buildDistribusiChartData(data)
  const hasAny = chartData.some((row) => row.total > 0)

  return (
    <Card className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">Distribusi Status per Modul</h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Komposisi pengajuan menunggu verifikasi, revisi, selesai/disetujui, dan ditolak/batal.
        </p>
      </div>

      {!hasAny ? (
        <EmptyState
          title="Belum ada distribusi status"
          description="Grafik distribusi status akan muncul setelah pengajuan tercatat."
        />
      ) : (
        <>
          <div className="h-64 w-full min-w-0" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#efe3e9" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#523b49' }}
                  axisLine={{ stroke: '#dfcbd5' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#684c5d' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value, name) => [formatAngka(Number(value ?? 0)), String(name)]}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    borderColor: '#dfcbd5',
                    backgroundColor: '#fffdf9',
                    color: '#220613',
                    fontSize: '0.75rem',
                  }}
                  itemStyle={{ color: '#523b49' }}
                />
                <Legend wrapperStyle={{ fontSize: '0.75rem', color: '#684c5d' }} />
                <Bar dataKey="menunggu" name="Menunggu" stackId="status" fill="#d88a0b" radius={[0, 0, 0, 0]} />
                <Bar dataKey="revisi" name="Revisi" stackId="status" fill="#9456c1" radius={[0, 0, 0, 0]} />
                <Bar dataKey="selesai" name="Selesai / Disetujui" stackId="status" fill="#4f7228" radius={[0, 0, 0, 0]} />
                <Bar dataKey="ditolak_batal" name="Ditolak / Batal" stackId="status" fill="#7d6071" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <details className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
            <summary className="cursor-pointer font-semibold text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700">
              Rincian tabel status per modul (aksesibilitas)
            </summary>
            <div className="mt-2 max-h-48 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-1.5 pr-3 font-semibold">Modul</th>
                    <th className="py-1.5 pr-3 font-semibold">Status</th>
                    <th className="py-1.5 font-semibold text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => (
                    <tr
                      key={`${item.layanan}-${item.status}`}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="py-1 pr-3">{LAYANAN_LABEL[item.layanan]}</td>
                      <td className="py-1 pr-3">{statusLabel(item.status, item.layanan)}</td>
                      <td className="py-1 text-right font-medium tabular-nums">
                        {formatAngka(item.jumlah)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </Card>
  )
}
