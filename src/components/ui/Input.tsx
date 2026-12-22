import { forwardRef } from 'react'
import type { InputHTMLAttributes } from 'react'
import { cn } from './utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> { invalid?: boolean }

export const inputClassName = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 disabled:bg-slate-100'

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ invalid, className, 'aria-describedby': describedBy, ...props }, ref) {
  return <input ref={ref} {...props} aria-invalid={invalid || undefined} aria-describedby={describedBy} className={cn(inputClassName, invalid && 'border-red-700 focus:border-red-700 focus:ring-red-700/20', className)} />
})
