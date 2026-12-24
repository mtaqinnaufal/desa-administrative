import type { JenisLayanan, StatusLayanan } from '@/types/domain'
import { statusLabel, statusTone } from '@/lib/status'
import { Badge } from '@/components/ui'
import { AppIcon, type IconName } from '@/components/icons'

const ICONS: Record<StatusLayanan, IconName> = {
  menunggu_rt: 'clock',
  menunggu_rw: 'clock',
  menunggu_pusat: 'clock',
  revisi: 'file-warning',
  ditolak: 'close',
  dibatalkan: 'close',
  disetujui: 'file-check',
  selesai: 'check',
  tersalurkan: 'check',
  dipinjam: 'clock',
  dikembalikan: 'check',
}

export function StatusBadge({ status, jenis, className }: { status: StatusLayanan; jenis?: JenisLayanan; className?: string }) {
  const icon = ICONS[status] ?? 'info'
  return <Badge tone={statusTone(status)} className={className}><AppIcon name={icon} className="size-3.5" />{statusLabel(status, jenis)}</Badge>
}
