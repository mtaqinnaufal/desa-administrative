import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card } from '@/components/ui'
import { EmptyState } from '@/components/workflow'
import { formatAngka, formatTanggal } from '@/lib/format'
import type { TrenHarian } from '../types'
import { formatTanggalPendek } from '../utils'

interface TrenChartProps {
  data: TrenHarian[]
}

export function TrenChart({ data }: TrenChartProps) {
  const total30Hari = data.reduce((sum, item) => sum + item.jumlah, 0)
  const puncak = data.reduce<TrenHarian | null>(
    (max, item) => (!max || item.jumlah > max.jumlah ? item : max),
    null,
  )

  return (
    <Card className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">Tren Pengajuan 30 Hari Terakhir</h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Total {formatAngka(total30Hari)} pengajuan masuk dalam 30 hari terakhir
            {puncak && puncak.jumlah > 0
              ? ` · Puncak ${formatAngka(puncak.jumlah)} pada ${formatTanggal(puncak.tanggal)}`
              : ''}
            .
          </p>
        </div>
      </div>

      {data.length === 0 ? (
        <EmptyState
          title="Belum ada data tren"
          description="Data tren pengajuan 30 hari terakhir akan tampil setelah ada pengajuan masuk."
        />
      ) : (
        <>
          <div className="h-64 w-full min-w-0" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="trenFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f766e" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="tanggal"
                  tickFormatter={formatTanggalPendek}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  minTickGap={24}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  labelFormatter={(label) => formatTanggal(String(label))}
                  formatter={(value) => [formatAngka(Number(value ?? 0)), 'Pengajuan']}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    borderColor: '#cbd5e1',
                    fontSize: '0.75rem',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="jumlah"
                  stroke="#0f766e"
                  strokeWidth={2}
                  fill="url(#trenFill)"
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <details className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
            <summary className="cursor-pointer font-semibold text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700">
              Ringkasan tabel tren 30 hari (aksesibilitas)
            </summary>
            <div className="mt-2 max-h-48 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-1.5 pr-3 font-semibold">Tanggal (WIB)</th>
                    <th className="py-1.5 font-semibold text-right">Jumlah Pengajuan</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((row) => (
                    <tr key={row.tanggal} className="border-b border-slate-100 last:border-0">
                      <td className="py-1 pr-3">{formatTanggal(row.tanggal)}</td>
                      <td className="py-1 text-right font-medium tabular-nums">
                        {formatAngka(row.jumlah)}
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
