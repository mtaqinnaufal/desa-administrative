import { Card } from '@/components/ui'
import type { PemohonEmbed } from '../types'

interface PemohonInfoCardProps {
  pemohon: PemohonEmbed | null | undefined
  title?: string
}

export function PemohonInfoCard({ pemohon, title = 'Identitas Pemohon' }: PemohonInfoCardProps) {
  const wilayah =
    pemohon?.rt?.kode && pemohon?.rw?.kode
      ? `${pemohon.rt.kode} / ${pemohon.rw.kode}`
      : pemohon?.rt?.kode ?? pemohon?.rw?.kode ?? '—'

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium text-slate-500">Nama Lengkap</dt>
          <dd className="mt-0.5 font-semibold text-slate-900">{pemohon?.nama_lengkap ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">NIK</dt>
          <dd className="mt-0.5 font-mono text-slate-900">{pemohon?.nik ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">Wilayah</dt>
          <dd className="mt-0.5 text-slate-900">{wilayah}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">No. HP</dt>
          <dd className="mt-0.5 text-slate-900">{pemohon?.no_hp ?? '—'}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs font-medium text-slate-500">Alamat</dt>
          <dd className="mt-0.5 text-slate-900">{pemohon?.alamat ?? '—'}</dd>
        </div>
      </dl>
    </Card>
  )
}
