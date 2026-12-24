import { forwardRef } from 'react'
import type { InputHTMLAttributes } from 'react'
import { cn } from './utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> { invalid?: boolean }

export const inputClassName = 'min-h-11 w-full min-w-0 rounded-xl border border-plum-200 bg-white px-3.5 py-2 text-slate-900 placeholder:text-slate-500 transition-[border-color,box-shadow] duration-200 hover:border-plum-300 focus:border-plum-600 focus:outline-none focus:ring-4 focus:ring-amber-300/40 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500'

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ invalid, className, 'aria-describedby': describedBy, ...props }, ref) {
  return <input ref={ref} {...props} aria-invalid={invalid || undefined} aria-describedby={describedBy} className={cn(inputClassName, invalid && 'border-red-700 bg-red-50/40 focus:border-red-700 focus:ring-red-300/40', className)} />
})
