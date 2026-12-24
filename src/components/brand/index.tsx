import type { HTMLAttributes } from 'react'
import { cn } from '@/components/ui/utils'

export function BrandMark({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      {...props}
      aria-hidden="true"
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-plum-900 text-white',
        className,
      )}
    >
      <svg viewBox="0 0 40 40" className="size-[72%]" fill="none">
        <path d="M7 13 20 5l13 8v17H7V13Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M15 30V19h10v11M18 19v-4h4v4" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      </svg>
    </span>
  )
}
