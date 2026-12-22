import type { HTMLAttributes, ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { cn } from './utils'

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'info' | 'success' | 'warning' | 'error'
  title?: string
  children?: ReactNode
}

const styles = {
  info: { className: 'border-sky-300 bg-sky-50 text-sky-950', Icon: Info },
  success: { className: 'border-emerald-300 bg-emerald-50 text-emerald-950', Icon: CircleCheck },
  warning: { className: 'border-amber-300 bg-amber-50 text-amber-950', Icon: TriangleAlert },
  error: { className: 'border-red-300 bg-red-50 text-red-950', Icon: CircleAlert },
}

export function Alert({ tone = 'info', title, children, className, ...props }: AlertProps) {
  const { className: toneClass, Icon } = styles[tone]
  return (
    <div {...props} role={tone === 'error' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-xl border p-4 text-sm', toneClass, className)}>
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0">{title && <p className="font-semibold">{title}</p>}{children && <div className={title ? 'mt-1' : ''}>{children}</div>}</div>
    </div>
  )
}
