import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { ClassValue } from 'clsx'

export function cn(...values: ClassValue[]): string {
  return twMerge(clsx(values))
}
