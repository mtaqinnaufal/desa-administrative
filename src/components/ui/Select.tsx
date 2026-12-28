import type { SelectHTMLAttributes } from 'react'
import { AppIcon } from '@/components/icons'
import { cn } from './utils'
import { inputClassName } from './Input'

export interface SelectOption { value: string; label: string }
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[]
  placeholder?: string
  invalid?: boolean
}

export function Select({ options, placeholder, invalid, className, ...props }: SelectProps) {
  return (
    <span className="relative block">
      <select {...props} aria-invalid={invalid || props['aria-invalid'] || undefined} className={cn(inputClassName, 'appearance-none pr-10', invalid && 'border-red-700 focus:border-red-700 focus:ring-red-700/20', className)}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <AppIcon name="chevron-down" aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-plum-600" />
    </span>
  )
}
