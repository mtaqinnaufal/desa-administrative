import { useEffect, useState } from 'react'
import type { StatusLayanan } from '@/types/domain'
import { slaIndicator, SLA_LABEL } from '@/lib/sla'
import { Badge } from '@/components/ui'
import { AppIcon, type IconName } from '@/components/icons'

const ICONS: Record<'tepat' | 'mendekati' | 'terlambat' | 'tidak_aktif', IconName> = { tepat: 'clock', mendekati: 'timer', terlambat: 'alert', tidak_aktif: 'clock' }
const TONES = { tepat: 'green', mendekati: 'amber', terlambat: 'red', tidak_aktif: 'neutral' } as const

export function SlaBadge({ status, stageEnteredAt }: { status: StatusLayanan; stageEnteredAt: string }) {
  const [, setMinute] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setMinute((value) => value + 1), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const indicator = slaIndicator(status, stageEnteredAt)
  if (indicator.level === 'tidak_aktif') return null
  const icon = ICONS[indicator.level]
  return <Badge tone={TONES[indicator.level]} title={indicator.tenggat ? `Tenggat ${new Date(indicator.tenggat).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB` : undefined}>
    <AppIcon name={icon} className="size-3.5" />{SLA_LABEL[indicator.level]}
  </Badge>
}
