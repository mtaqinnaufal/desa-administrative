import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from './utils'
import { AppIcon, type IconName } from '@/components/icons'

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'info' | 'success' | 'warning' | 'error'
  title?: string
  children?: ReactNode
}

const styles = {
  info: { className: 'border-sky-200 bg-sky-50/80 text-sky-950', icon: 'info' },
  success: { className: 'border-emerald-200 bg-emerald-50/80 text-emerald-950', icon: 'check-circle' },
  warning: { className: 'border-amber-200 bg-amber-50/80 text-amber-950', icon: 'warning' },
  error: { className: 'border-red-200 bg-red-50/80 text-red-950', icon: 'alert' },
}

export function Alert({ tone = 'info', title, children, className, ...props }: AlertProps) {
  const { className: toneClass, icon } = styles[tone] as { className: string; icon: IconName }
  return (
    <div {...props} role={tone === 'error' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-2xl border p-4 text-sm leading-relaxed', toneClass, className)}>
      <AppIcon name={icon} className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0">{title && <p className="font-bold">{title}</p>}{children && <div className={title ? 'mt-1' : ''}>{children}</div>}</div>
    </div>
  )
}
