import { Card } from '@/components/ui'
import { formatAngka, formatRupiah } from '@/lib/format'
import type { BansosPendaftaran } from '@/types/domain'

interface BansosDataDisplayProps {
  pendaftaran: Pick<
    BansosPendaftaran,
    'alasan' | 'penghasilan' | 'tanggungan' | 'kondisi_khusus'
  >
}

export function BansosDataDisplay({ pendaftaran }: BansosDataDisplayProps) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-base font-bold text-slate-900">Data Pendaftaran Bantuan</h2>
      <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium text-slate-500">Penghasilan Bulanan</dt>
          <dd className="mt-0.5 font-semibold text-slate-900">
            {formatRupiah(Number(pendaftaran.penghasilan ?? 0))}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">Jumlah Tanggungan</dt>
          <dd className="mt-0.5 font-semibold text-slate-900">
            {formatAngka(Number(pendaftaran.tanggungan ?? 0))} orang
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs font-medium text-slate-500">Alasan / Kebutuhan</dt>
          <dd className="mt-1 whitespace-pre-line text-slate-900">{pendaftaran.alasan}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs font-medium text-slate-500">Kondisi Khusus</dt>
          <dd className="mt-1 whitespace-pre-line text-slate-900">
            {pendaftaran.kondisi_khusus || 'Tidak ada keterangan tambahan'}
          </dd>
        </div>
      </dl>
    </Card>
  )
}
