import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { TumpalRule } from '@/components/brand'

export interface PageHeaderProps {
  title: string
  description?: string
  backTo?: string
  actions?: ReactNode
}

export function PageHeader({ title, description, backTo, actions }: PageHeaderProps) {
  return (
    <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {backTo && (
          <Link
            to={backTo}
            className="mb-3 inline-flex min-h-9 items-center gap-2 rounded-full border border-plum-200 bg-white/80 px-3 text-sm font-semibold text-plum-800 transition hover:border-plum-300 hover:bg-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Kembali
          </Link>
        )}
        <TumpalRule className="mb-3 h-1.5 w-14 text-saffron-500" />
        <h1 className="text-[1.65rem] leading-[1.08] font-bold tracking-[-0.03em] text-plum-950 sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2.5 max-w-[65ch] text-sm leading-6 text-slate-600 sm:text-base">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
