import { Check, CircleHelp, Clock3, FileCheck2, FileWarning, X } from 'lucide-react'
import type { JenisLayanan, StatusLayanan } from '@/types/domain'
import { statusLabel, statusTone } from '@/lib/status'
import { Badge } from '@/components/ui'

const ICONS: Record<StatusLayanan, typeof Check> = {
  menunggu_rt: Clock3,
  menunggu_rw: Clock3,
  menunggu_pusat: Clock3,
  revisi: FileWarning,
  ditolak: X,
  dibatalkan: X,
  disetujui: FileCheck2,
  selesai: Check,
  tersalurkan: Check,
  dipinjam: Clock3,
  dikembalikan: Check,
}

export function StatusBadge({ status, jenis, className }: { status: StatusLayanan; jenis?: JenisLayanan; className?: string }) {
  const Icon = ICONS[status] ?? CircleHelp
  return <Badge tone={statusTone(status)} className={className}><Icon aria-hidden="true" className="size-3.5" />{statusLabel(status, jenis)}</Badge>
}
