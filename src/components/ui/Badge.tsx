import type { HTMLAttributes } from 'react'
import { cn } from './utils'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> { tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue' }

const tones = {
  neutral: 'border-plum-200/70 bg-plum-50 text-plum-800',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  amber: 'border-amber-200 bg-amber-50 text-amber-900',
  red: 'border-red-200 bg-red-50 text-red-900',
  blue: 'border-sky-200 bg-sky-50 text-sky-900',
}

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return <span {...props} className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold leading-none', tones[tone], className)} />
}
