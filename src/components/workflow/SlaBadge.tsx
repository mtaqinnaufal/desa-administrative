import { useEffect, useState } from 'react'
import { AlertTriangle, Clock3, Timer } from 'lucide-react'
import type { StatusLayanan } from '@/types/domain'
import { slaIndicator, SLA_LABEL } from '@/lib/sla'
import { Badge } from '@/components/ui'

const ICONS = { tepat: Clock3, mendekati: Timer, terlambat: AlertTriangle, tidak_aktif: Clock3 } as const
const TONES = { tepat: 'green', mendekati: 'amber', terlambat: 'red', tidak_aktif: 'neutral' } as const

export function SlaBadge({ status, stageEnteredAt }: { status: StatusLayanan; stageEnteredAt: string }) {
  const [, setMinute] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setMinute((value) => value + 1), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const indicator = slaIndicator(status, stageEnteredAt)
  if (indicator.level === 'tidak_aktif') return null
  const Icon = ICONS[indicator.level]
  return <Badge tone={TONES[indicator.level]} title={indicator.tenggat ? `Tenggat ${new Date(indicator.tenggat).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB` : undefined}>
    <Icon aria-hidden="true" className="size-3.5" />{SLA_LABEL[indicator.level]}
  </Badge>
}
