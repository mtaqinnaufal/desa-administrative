import type { HTMLAttributes } from 'react'
import { useId } from 'react'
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

export function VillageSeal({
  className,
  title,
  animated = false,
}: {
  className?: string
  title?: string
  animated?: boolean
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const ringPath = `${id}-ring`
  return (
    <svg
      viewBox="0 0 200 200"
      className={cn('overflow-visible', animated && 'animate-stamp', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      fill="none"
    >
      <defs>
        <path
          id={ringPath}
          d="M 100,100 m -74,0 a 74,74 0 1,1 148,0 a 74,74 0 1,1 -148,0"
        />
      </defs>
      <circle cx="100" cy="100" r="96" stroke="currentColor" strokeWidth="3.2" />
      <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1.2" />
      <circle
        cx="100"
        cy="100"
        r="57"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="4 4"
      />
      <text
        fill="currentColor"
        fontSize="11.4"
        fontWeight="700"
        letterSpacing="2.1"
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        <textPath href={`#${ringPath}`} startOffset="50%" textAnchor="middle">
          DESA SUMBERMAKMUR • KEC. SUKAMAJU • KAB. CENDANA •
        </textPath>
      </text>
      <path d="M100 46l4.5 6.5L100 59l-4.5-6.5L100 46Z" fill="currentColor" />
      <path d="M100 141l4.5 6.5-4.5 6.5-4.5-6.5 4.5-6.5Z" fill="currentColor" />
      <text
        x="100"
        y="101"
        textAnchor="middle"
        fill="currentColor"
        fontSize="25"
        fontWeight="800"
        letterSpacing="-0.5"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        LADESA
      </text>
      <text
        x="100"
        y="119"
        textAnchor="middle"
        fill="currentColor"
        fontSize="8.4"
        fontWeight="700"
        letterSpacing="2.6"
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        CAP LAYANAN
      </text>
    </svg>
  )
}

export function TumpalRule({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <div aria-hidden="true" className={cn('overflow-hidden leading-none', className)} {...props}>
      <svg className="block h-full w-full" viewBox="0 0 240 12" preserveAspectRatio="none">
        <defs>
          <pattern id={id} width="20" height="12" patternUnits="userSpaceOnUse">
            <path d="M0 12L10 0l10 12Z" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="240" height="12" fill={`url(#${id})`} />
      </svg>
    </div>
  )
}
