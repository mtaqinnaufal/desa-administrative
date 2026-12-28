import type { HTMLAttributes } from 'react'
import { cn } from '@/components/ui/utils'

export function BrandMark({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      {...props}
      aria-hidden="true"
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white',
        className,
      )}
    >
      <svg viewBox="0 0 40 40" className="size-[72%]" fill="none">
        <path d="M4 16 20 6l16 10M8 18v13h24V18" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M15 31V19h10v12" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="20" cy="13" r="2" fill="#fcd34d" />
      </svg>
    </span>
  )
}
