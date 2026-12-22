import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Alert } from '@/components/ui'
import { router } from '@/app/router'
import { AuthProvider } from '@/lib/auth'
import { queryClient } from '@/lib/query'
import { isEnvConfigured } from '@/lib/env'

export default function App() {
  if (!isEnvConfigured) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <Alert tone="error" title="Konfigurasi LADESA belum lengkap">
          Salin <code>.env.example</code> menjadi <code>.env.local</code>, lalu isi URL Supabase dan anon key untuk menjalankan aplikasi.
        </Alert>
      </main>
    )
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
        <Toaster richColors position="top-center" />
      </AuthProvider>
    </QueryClientProvider>
  )
}
