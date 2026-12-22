import type { ReactElement, ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Alert } from '@/components/ui'
import { env, isEnvConfigured } from '@/lib/env'
import { useAuth } from '@/lib/auth'
import { homePathUntukRole } from '@/lib/status'
import type { UserRole } from '@/types/domain'
import { PublicLayout } from '@/layouts/PublicLayout'
import { RoleShell } from '@/layouts/RoleShell'

export function RequireAuth({ allow, children }: { allow: UserRole[]; children: ReactNode }) {
  const { session, profile, loading } = useAuth()
  const location = useLocation()

  if (!isEnvConfigured) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <Alert tone="error" title="Konfigurasi LADESA belum lengkap">
          <p>Salin <code>.env.example</code> menjadi <code>.env.local</code>, lalu isi URL Supabase dan anon key.</p>
          <p className="mt-2">Proyek yang diharapkan: {env.supabaseUrl}</p>
        </Alert>
      </main>
    )
  }

  if (loading) {
    return <main className="mx-auto max-w-2xl px-4 py-16" aria-live="polite"><p role="status">Memeriksa sesi…</p></main>
  }
  if (!session) return <Navigate to="/masuk" replace state={{ from: location }} />
  if (!profile) {
    return <main className="mx-auto max-w-2xl px-4 py-16"><Alert tone="error" title="Profil akun tidak tersedia">Silakan keluar lalu masuk kembali, atau hubungi administrator desa.</Alert></main>
  }
  if (!allow.includes(profile.role)) return <Navigate to={homePathUntukRole(profile.role)} replace />
  return <RoleShell>{children}</RoleShell>
}

export function withShell(allow: UserRole[], element: ReactNode): ReactElement {
  return <RequireAuth allow={allow}>{element}</RequireAuth>
}

export function withPublic(element: ReactNode): ReactElement {
  return <PublicLayout>{element}</PublicLayout>
}
