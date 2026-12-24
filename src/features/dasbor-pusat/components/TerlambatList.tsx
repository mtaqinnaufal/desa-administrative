import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import { Card } from '@/components/ui'
import { EmptyState, SlaBadge, StatusBadge } from '@/components/workflow'
import { formatTanggalJam } from '@/lib/format'
import type { PengajuanTerlambat } from '../types'
import { LAYANAN_LABEL } from '../utils'

interface TerlambatListProps {
  items: PengajuanTerlambat[]
}

export function TerlambatList({ items }: TerlambatListProps) {
  return (
    <Card className="flex min-w-0 flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">Pengajuan Terlambat Aktif</h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Maksimal 20 pengajuan yang melampaui target SLA tahap saat ini, diurutkan dari paling lama terlambat.
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<AppIcon name="check-circle" aria-hidden="true" className="size-6 text-emerald-700" />}
          title="Tidak ada pengajuan terlambat"
          description="Seluruh pengajuan aktif saat ini berada dalam batas waktu SLA."
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((item) => (
            <li key={`${item.jenis_layanan}-${item.id}`} className="py-3 first:pt-0 last:pb-0">
              <Link
                to={`/admin/${item.jenis_layanan}/${item.id}`}
                className="group flex flex-col gap-2 rounded-xl p-2 -mx-2 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-teal-800">
                      {item.kode_resi}
                    </span>
                    <span className="text-xs text-slate-500">·</span>
                    <span className="text-xs font-medium text-slate-700">
                      {LAYANAN_LABEL[item.jenis_layanan]}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 group-hover:underline">
                    Tinjau
                    <AppIcon name="arrow-right" aria-hidden="true" className="size-3.5" />
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} jenis={item.jenis_layanan} />
                  <SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} />
                </div>

                <p className="text-xs text-slate-600">
                  Pemohon: <span className="font-medium text-slate-900">{item.nama_pemohon}</span>
                  {item.rt_kode || item.rw_kode
                    ? ` (${[item.rt_kode, item.rw_kode].filter(Boolean).join(' / ')})`
                    : ''}
                  {' · Masuk tahap '}
                  {formatTanggalJam(item.stage_entered_at)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
