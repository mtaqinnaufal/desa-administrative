import { supabase } from '@/lib/supabase'
import type { StatistikDasbor } from './types'

export async function fetchStatistikDasbor(): Promise<StatistikDasbor> {
  const { data, error } = await supabase.rpc('statistik_dasbor')
  if (error) {
    throw error
  }
  return data as StatistikDasbor
}
