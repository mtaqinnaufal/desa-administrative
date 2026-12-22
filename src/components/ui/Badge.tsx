import type { HTMLAttributes } from 'react'
import { cn } from './utils'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> { tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue' }

const tones = {
  neutral: 'bg-slate-100 text-slate-800',
  green: 'bg-emerald-100 text-emerald-900',
  amber: 'bg-amber-100 text-amber-950',
  red: 'bg-red-100 text-red-900',
  blue: 'bg-sky-100 text-sky-900',
}

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return <span {...props} className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', tones[tone], className)} />
}
