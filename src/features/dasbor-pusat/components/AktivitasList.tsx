import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import { Card } from '@/components/ui'
import { EmptyState } from '@/components/workflow'
import { formatTanggalJam } from '@/lib/format'
import { AKSI_LABEL, TAHAP_LABEL } from '@/lib/status'
import type { AktivitasTerbaru } from '../types'
import { LAYANAN_SINGKAT } from '../utils'

interface AktivitasListProps {
  items: AktivitasTerbaru[]
}

export function AktivitasList({ items }: AktivitasListProps) {
  return (
    <Card className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">Aktivitas Terbaru</h2>
        <p className="mt-0.5 text-xs text-slate-600">
          10 catatan audit terakhir dari seluruh layanan desa.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<AppIcon name="history" aria-hidden="true" className="size-6" />}
          title="Belum ada aktivitas"
          description="Aktivitas terbaru akan muncul setelah ada pengajuan atau keputusan admin."
        />
      ) : (
        <ol className="divide-y divide-slate-100">
          {items.map((item) => {
            const labelAksi = AKSI_LABEL[item.aksi] ?? item.aksi
            const labelTahap = item.tahap ? ` (${TAHAP_LABEL[item.tahap]})` : ''
            return (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                <Link
                  to={`/admin/${item.jenis_layanan}/${item.pengajuan_id}`}
                  className="block rounded-xl p-2 -mx-2 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {labelAksi}
                      <span className="font-normal text-slate-600">{labelTahap}</span>
                    </p>
                    <span className="text-xs text-slate-500">{formatTanggalJam(item.waktu)}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    <span className="font-medium text-slate-800">
                      {LAYANAN_SINGKAT[item.jenis_layanan]}
                    </span>
                    {item.kode_resi ? ` · ${item.kode_resi}` : ''}
                    {item.actor_nama ? ` · oleh ${item.actor_nama}` : ''}
                  </p>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}
