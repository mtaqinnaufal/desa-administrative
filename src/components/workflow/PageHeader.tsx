import type { ReactNode } from 'react'
import { AppIcon } from '@/components/icons'
import { Link } from 'react-router-dom'
export interface PageHeaderProps {
  title: string
  description?: string
  backTo?: string
  actions?: ReactNode
}

export function PageHeader({ title, description, backTo, actions }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {backTo && (
          <Link
            to={backTo}
            className="mb-2.5 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-plum-800 transition-colors hover:text-plum-950 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            <AppIcon name="arrow-left" aria-hidden="true" className="size-4" />
            Kembali
          </Link>
        )}
        <h1 className="text-[1.65rem] leading-[1.08] font-bold tracking-[-0.03em] text-plum-950 sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-[65ch] text-sm leading-6 text-slate-600 sm:text-base">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
