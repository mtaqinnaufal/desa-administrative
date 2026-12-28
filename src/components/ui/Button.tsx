import type { ButtonHTMLAttributes } from 'react'
import { AppIcon } from '@/components/icons'
import { cn } from './utils'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

const variants = {
  primary: 'bg-teal-700 text-white hover:bg-teal-800 active:bg-teal-900 shadow-[0_10px_24px_-14px_rgb(15_81_50/85%)]',
  secondary: 'border border-amber-200 bg-amber-50 text-plum-900 hover:border-amber-300 hover:bg-amber-100',
  outline: 'border border-plum-200 bg-white text-plum-900 hover:border-plum-300 hover:bg-plum-50',
  ghost: 'text-plum-800 hover:bg-plum-100/70',
  danger: 'bg-red-700 text-white hover:bg-red-800 active:bg-red-900 shadow-[0_10px_24px_-14px_rgb(169_24_59/80%)]',
}

const sizes = { sm: 'min-h-11 px-3.5 text-sm', md: 'min-h-12 px-5 text-base', lg: 'min-h-12 px-6 text-base' }

export function Button({ variant = 'primary', size = 'md', loading = false, disabled, className, type = 'button', children, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold tracking-[-0.005em] transition-[background-color,color,border-color,box-shadow,transform] duration-200 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-55 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-700',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {loading && <AppIcon name="loader" aria-hidden="true" className="size-4 animate-spin" />}
      {children}
    </button>
  )
}
