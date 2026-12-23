import { Card } from '@/components/ui'
import type { PemohonEmbed } from '../types'

interface PemohonReadonlyCardProps {
  title?: string
  pemohon: PemohonEmbed | null | undefined
}

export function PemohonReadonlyCard({ title = 'Data Pemohon', pemohon }: PemohonReadonlyCardProps) {
  if (!pemohon) return null

  const wilayah = [pemohon.rt?.kode, pemohon.rw?.kode].filter(Boolean).join(' / ') || '—'

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-slate-950">{title}</h2>
        <span className="text-xs font-medium text-slate-600">Otomatis dari profil</span>
      </div>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Nama Lengkap</dt>
          <dd className="mt-1 text-sm font-medium text-slate-900">{pemohon.nama_lengkap}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">NIK</dt>
          <dd className="mt-1 font-mono text-sm text-slate-900">{pemohon.nik}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Alamat</dt>
          <dd className="mt-1 text-sm text-slate-900">{pemohon.alamat}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Wilayah</dt>
          <dd className="mt-1 text-sm text-slate-900">{wilayah}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">No. HP</dt>
          <dd className="mt-1 text-sm text-slate-900">{pemohon.no_hp || '—'}</dd>
        </div>
      </dl>
    </Card>
  )
}
