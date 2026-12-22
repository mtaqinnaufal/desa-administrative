import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'
import { Card } from '@/components/ui'

export interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
  icon?: ReactNode
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-center px-5 py-10 text-center">
      <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-800">{icon ?? <Inbox aria-hidden="true" className="size-6" />}</span>
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      {description && <p className="mt-2 max-w-lg text-sm leading-6 text-slate-600">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </Card>
  )
}
