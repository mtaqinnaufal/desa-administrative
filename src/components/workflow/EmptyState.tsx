import type { ReactNode } from 'react'
import { AppIcon } from '@/components/icons'
import { Card } from '@/components/ui'

export interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
  icon?: ReactNode
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-center border-dashed border-plum-200 bg-plum-50/40 px-5 py-11 text-center">
      <span className="mb-4 inline-flex size-12 items-center justify-center rounded-lg border border-plum-100 bg-white text-plum-700">
        {icon ?? <AppIcon name="inbox" aria-hidden="true" className="size-6" />}
      </span>
      <h2 className="text-xl font-bold text-plum-950">{title}</h2>
      {description && <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </Card>
  )
}
