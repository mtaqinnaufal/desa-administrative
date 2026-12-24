import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { cn } from './utils'

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
  error?: string
}

export function Checkbox({ label, error, id, className, ...props }: CheckboxProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  return (
    <div className={cn('grid gap-1.5', className)}>
      <label htmlFor={inputId} className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm text-slate-800">
        <input {...props} id={inputId} type="checkbox" aria-invalid={Boolean(error) || undefined} aria-describedby={error ? errorId : undefined} className="size-5 rounded-md border-plum-300 accent-teal-700 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800" />
        <span>{label}</span>
      </label>
      {error && <p id={errorId} className="text-sm font-medium text-red-700" aria-live="polite">{error}</p>}
    </div>
  )
}
