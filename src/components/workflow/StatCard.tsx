import type { ReactNode } from 'react'
import { Card } from '@/components/ui'
import { cn } from '@/components/ui/utils'

export interface StatCardProps {
  label: string
  value: ReactNode
  hint?: string
  icon?: ReactNode
  tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue'
}

const iconTones = {
  neutral: 'bg-slate-100 text-slate-700',
  green: 'bg-emerald-100 text-emerald-900',
  amber: 'bg-amber-100 text-amber-950',
  red: 'bg-red-100 text-red-900',
  blue: 'bg-sky-100 text-sky-900',
}

export function StatCard({ label, value, hint, icon, tone = 'neutral' }: StatCardProps) {
  return (
    <Card className="flex min-w-0 items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <p className="mt-2 break-words text-2xl font-bold tabular-nums text-slate-950">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-600">{hint}</p>}
      </div>
      {icon && <span aria-hidden="true" className={cn('inline-flex size-10 shrink-0 items-center justify-center rounded-xl', iconTones[tone])}>{icon}</span>}
    </Card>
  )
}
