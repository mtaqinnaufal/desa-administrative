import type { HTMLAttributes } from 'react'
import { cn } from './utils'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn('rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_4px_16px_-8px_rgb(15_81_50/12%)]', className)} />
}
