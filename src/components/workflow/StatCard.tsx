import type { ReactNode } from 'react'
import { Card } from '@/components/ui'
import { cn } from '@/components/ui/utils'

export interface StatCardProps {
  label: string
  value: ReactNode
  hint?: string
  icon?: ReactNode
  tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue' | 'teal' | 'default'
}

const iconTones = {
  teal: 'bg-plum-100 text-plum-800',
  default: 'bg-plum-50 text-plum-700',
  neutral: 'bg-plum-50 text-plum-700',
  green: 'bg-emerald-100 text-emerald-800',
  amber: 'bg-amber-100 text-amber-900',
  red: 'bg-red-100 text-red-900',
  blue: 'bg-sky-100 text-sky-800',
}

export function StatCard({ label, value, hint, icon, tone = 'neutral' }: StatCardProps) {
  return (
    <Card className="stat-item flex min-w-0 items-start justify-between gap-3" data-tone={tone}>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <p className="mt-1.5 break-words font-display text-[1.75rem] leading-tight font-bold tabular-nums tracking-tight text-plum-950">
          {value}
        </p>
        {hint && <p className="mt-1.5 text-sm leading-5 text-slate-600">{hint}</p>}
      </div>
      {icon && (
        <span
          aria-hidden="true"
          className={cn('inline-flex size-10 shrink-0 items-center justify-center rounded-full', iconTones[tone])}
        >
          {icon}
        </span>
      )}
    </Card>
  )
}
