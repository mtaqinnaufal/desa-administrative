import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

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
        {backTo && <Link to={backTo} className="mb-3 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-teal-800 hover:text-teal-950"><ArrowLeft aria-hidden="true" className="size-4" />Kembali</Link>}
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
