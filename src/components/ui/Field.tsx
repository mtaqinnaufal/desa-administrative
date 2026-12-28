import { cloneElement, isValidElement, useId } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { cn } from './utils'

export interface FieldProps {
  label: ReactNode
  htmlFor?: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactElement | ReactNode
  className?: string
}

export function Field({ label, htmlFor, error, hint, required, children, className }: FieldProps) {
  const generatedId = useId()
  const child = isValidElement(children) ? children as ReactElement<Record<string, unknown>> : null
  const controlId = htmlFor ?? (typeof child?.props.id === 'string' ? child.props.id : generatedId)
  const descriptionId = `${controlId}-description`
  const describedBy = [typeof child?.props['aria-describedby'] === 'string' ? child.props['aria-describedby'] : null, hint || error ? descriptionId : null].filter(Boolean).join(' ') || undefined
  const control = child
    ? cloneElement(child, {
        id: controlId,
        'aria-invalid': Boolean(error) || undefined,
        'aria-describedby': describedBy,
      })
    : children
  return (
    <div className={cn('grid min-w-0 gap-1.5', className)}>
      <label htmlFor={controlId} className="text-base font-semibold text-plum-900">
        {label}{required && <span aria-hidden="true" className="ml-1 text-red-700">*</span>}
        {required && <span className="sr-only"> (wajib)</span>}
      </label>
      {control}
      {hint && !error && <p id={descriptionId} className="text-sm text-slate-600">{hint}</p>}
      {error && <p id={descriptionId} className="text-sm font-medium text-red-700" aria-live="polite">{error}</p>}
    </div>
  )
}
