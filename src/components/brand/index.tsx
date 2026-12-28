import type { HTMLAttributes } from 'react'
import { cn } from '@/components/ui/utils'
import './wordmark.css'

export function BrandMark({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span {...props} translate="no" className={cn('ladesa-wordmark text-primary', className)}>
      ladesa
    </span>
  )
}
