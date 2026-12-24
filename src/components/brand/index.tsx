import type { HTMLAttributes } from 'react'
import { cn } from '@/components/ui/utils'

export function BrandMark({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      {...props}
      aria-hidden="true"
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-[inset_0_1px_0_rgb(255_255_255/18%)]',
        className,
      )}
    >
      <svg viewBox="0 0 40 40" className="size-full" fill="none">
        <path
          d="M13.5 10.5v18.8h13.2"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="27.6" cy="12.4" r="4.3" fill="var(--color-saffron-400)" />
      </svg>
    </span>
  )
}
