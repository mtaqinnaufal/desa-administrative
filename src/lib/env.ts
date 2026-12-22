const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''

export const env = {
  supabaseUrl: supabaseUrl || 'https://example.supabase.co',
  supabaseAnonKey: supabaseAnonKey || 'placeholder-anon-key',
  demoPassword: import.meta.env.VITE_DEMO_PASSWORD?.trim() ?? '',
  publicBaseUrl: import.meta.env.VITE_PUBLIC_BASE_URL?.trim() || 'http://localhost:5173',
}

export const isEnvConfigured = Boolean(supabaseUrl && supabaseAnonKey)
