import type { TextareaHTMLAttributes } from 'react'
import { cn } from './utils'
import { inputClassName } from './Input'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> { invalid?: boolean }

export function Textarea({ invalid, className, ...props }: TextareaProps) {
  return <textarea {...props} aria-invalid={invalid || props['aria-invalid'] || undefined} className={cn(inputClassName, 'min-h-28 resize-y', invalid && 'border-red-700 focus:border-red-700 focus:ring-red-700/20', className)} />
}
