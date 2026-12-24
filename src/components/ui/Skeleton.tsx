import type { HTMLAttributes } from 'react'
import { cn } from './utils'

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} aria-hidden="true" className={cn('skeleton-shimmer rounded-xl motion-reduce:animate-none', className)} />
}
