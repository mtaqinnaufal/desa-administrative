import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import type { Pengaduan } from '@/types/domain'
import { formatTanggal } from '@/lib/format'
import { EmptyState, ErrorState, SlaBadge, StatusBadge } from '@/components/workflow'
import { Card, Skeleton } from '@/components/ui'

export function PengaduanCard({ item }: { item: Pengaduan }) {
  return (
    <Card className="grid gap-4 p-4 sm:p-5">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">{item.kategori} · {item.kode_resi}</p>
          <h2 className="mt-1 break-words text-lg font-bold text-slate-950">{item.judul}</h2>
        </div>
        <StatusBadge status={item.status} jenis="pengaduan" />
      </div>
      <p className="line-clamp-3 whitespace-pre-wrap text-sm text-slate-700">{item.deskripsi}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
        <span>Dikirim {formatTanggal(item.submitted_at)}</span>
        {item.patokan_lokasi && <span className="inline-flex items-center gap-1"><AppIcon name="map-pin" aria-hidden="true" className="size-4" />{item.patokan_lokasi}</span>}
        <SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} />
      </div>
      <div><Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800" to={`/app/pengaduan/${item.id}`}>Lihat detail <AppIcon name="arrow-right" aria-hidden="true" className="size-4" /></Link></div>
    </Card>
  )
}

export function PengaduanLoading() {
  return <div className="grid gap-4" aria-label="Memuat pengaduan" aria-busy="true"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>
}

export function PengaduanEmpty() {
  return <EmptyState icon={<AppIcon name="megaphone" aria-hidden="true" />} title="Belum ada pengaduan" description="Pengaduan Anda akan tampil di sini setelah dikirim." action={<Link className="inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800" to="/app/pengaduan/baru">Buat pengaduan</Link>} />
}

export function PengaduanError({ onRetry }: { onRetry: () => void }) {
  return <ErrorState title="Pengaduan belum dapat dimuat" message="Periksa koneksi Anda, lalu coba muat kembali." onRetry={onRetry} />
}
