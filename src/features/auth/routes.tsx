import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Link, Navigate, useLocation } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { ArrowRight, Fingerprint, ShieldCheck } from 'lucide-react'
import { Alert, Button, Card, Field, Input } from '@/components/ui'
import { useAuth } from '@/lib/auth'
import { env, isEnvConfigured } from '@/lib/env'
import { extractErrorMessage } from '@/lib/errors'
import { homePathUntukRole } from '@/lib/status'
import { withPublic } from '@/app/guards'

const schema = z.object({
  email: z.string().trim().email('Masukkan alamat email yang valid.'),
  password: z.string().min(1, 'Kata sandi wajib diisi.'),
})
type LoginValues = z.infer<typeof schema>

const quickAccounts = [
  { label: 'Warga', detail: 'Budi Santoso · RT 001 / RW 01', email: 'warga1@ladesa.demo' },
  { label: 'Admin RT', detail: 'Andi Pratama · RT 001', email: 'admin.rt001@ladesa.demo' },
  { label: 'Admin RW', detail: 'Rina Wulandari · RW 01', email: 'admin.rw01@ladesa.demo' },
  { label: 'Admin Pusat', detail: 'Suryadi · Seluruh desa', email: 'admin.pusat@ladesa.demo' },
]

const secondaryAccounts = [
  { name: 'Siti Aminah', email: 'warga2@ladesa.demo', role: 'Warga · RT 003 / RW 02' },
  { name: 'Dewi Lestari', email: 'admin.rt003@ladesa.demo', role: 'Admin RT · RT 003' },
  { name: 'Agus Salim', email: 'admin.rw02@ladesa.demo', role: 'Admin RW · RW 02' },
]

function LoginPage() {
  const { session, profile, loading, signIn } = useAuth()
  const location = useLocation()
  const [submitError, setSubmitError] = useState('')
  const [busyEmail, setBusyEmail] = useState<string | null>(null)
  const requestedPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname
  const roleHome = profile ? homePathUntukRole(profile.role) : '/app'
  const allowedHome = roleHome === '/admin'
    ? requestedPath === '/admin' || requestedPath?.startsWith('/admin/')
    : roleHome === '/app'
      ? requestedPath === '/app' || requestedPath?.startsWith('/app/')
      : requestedPath === '/pusat' || requestedPath?.startsWith('/pusat/')
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    defaultValues: { email: '', password: '' },
  })

  if (session && !loading && profile) return <Navigate to={allowedHome ? requestedPath! : roleHome} replace />

  const performLogin = async (email: string, password: string) => {
    setSubmitError('')
    setBusyEmail(email)
    try {
      await signIn(email, password)
    } catch (error) {
      setSubmitError(extractErrorMessage(error))
    } finally {
      setBusyEmail(null)
    }
  }

  const onSubmit = async (values: LoginValues) => performLogin(values.email.trim(), values.password)

  return (
    <div className="mx-auto grid max-w-5xl gap-8 py-2 lg:grid-cols-[1fr_0.95fr] lg:items-center lg:gap-12 lg:py-10">
      <section className="max-w-xl">
        <p className="eyebrow">Layanan administrasi desa</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Masuk ke LADESA</h1>
        <p className="mt-4 text-base leading-7 text-slate-600">Gunakan akun demo untuk melihat layanan dan alur sesuai peran. Sesi Anda tersimpan dengan aman di perangkat ini.</p>
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm leading-6 text-teal-950">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <p>Semua data di aplikasi ini fiktif. Kredensial demo dibagikan melalui kanal resmi.</p>
        </div>
      </section>

      <Card className="w-full p-5 sm:p-7">
        <h2 className="text-xl font-bold text-slate-950">Masuk dengan email</h2>
        <p className="mt-1 text-sm text-slate-600">Email dan kata sandi akun LADESA Anda.</p>
        {!isEnvConfigured && <Alert className="mt-5" tone="error" title="Konfigurasi Supabase belum tersedia">Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di <code>.env.local</code>, lalu muat ulang aplikasi.</Alert>}
        {submitError && <Alert className="mt-5" tone="error" title="Tidak dapat masuk" aria-live="assertive">{submitError}</Alert>}
        <form className="mt-5 grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Field label="Email" required error={errors.email?.message}>
            <Input type="email" autoComplete="username" inputMode="email" placeholder="nama@ladesa.demo" {...register('email')} disabled={!isEnvConfigured || isSubmitting || Boolean(busyEmail)} />
          </Field>
          <Field label="Kata sandi" required error={errors.password?.message}>
            <Input type="password" autoComplete="current-password" {...register('password')} disabled={!isEnvConfigured || isSubmitting || Boolean(busyEmail)} />
          </Field>
        <Button type="submit" className="mt-1 w-full" loading={isSubmitting || Boolean(busyEmail)} disabled={!isEnvConfigured || isSubmitting || Boolean(busyEmail)}>
            Masuk <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-slate-500"><span className="h-px flex-1 bg-slate-200" />atau masuk cepat<span className="h-px flex-1 bg-slate-200" /></div>
        <div className="grid gap-2 sm:grid-cols-2">
          {quickAccounts.map((account) => (
          <Button key={account.email} type="button" variant="outline" className="h-auto min-h-14 justify-start gap-3 py-2.5 text-left" disabled={!isEnvConfigured || Boolean(busyEmail) || isSubmitting} loading={busyEmail === account.email} onClick={() => {
              if (!env.demoPassword) {
                setSubmitError('Kata sandi demo belum dikonfigurasi. Isi VITE_DEMO_PASSWORD di .env.local.')
                return
              }
              setValue('email', account.email, { shouldValidate: true })
              void performLogin(account.email, env.demoPassword)
            }}>
              <Fingerprint aria-hidden="true" className="size-5 shrink-0 text-teal-800" />
              <span className="min-w-0"><span className="block text-sm font-semibold">Masuk sebagai {account.label}</span><span className="block truncate text-xs font-normal text-slate-600">{account.detail}</span></span>
            </Button>
          ))}
        </div>
        {!env.demoPassword && <p className="mt-3 text-sm text-amber-800" role="status">Masuk cepat memerlukan <code>VITE_DEMO_PASSWORD</code> di konfigurasi lokal.</p>}

        <details className="mt-6 rounded-xl border border-slate-200 px-4 py-3">
          <summary className="min-h-7 cursor-pointer font-semibold text-slate-800">Akun demo lainnya</summary>
          <ul className="mt-3 grid gap-2 text-sm text-slate-700">
            {secondaryAccounts.map((account) => <li key={account.email} className="rounded-lg bg-slate-50 p-3"><span className="font-semibold">{account.name}</span><span className="block text-slate-600">{account.role}</span><span className="block break-all font-mono text-xs">{account.email}</span></li>)}
          </ul>
        </details>
      </Card>
      <p className="text-sm text-slate-600 lg:col-span-2">Belum menemukan halaman? <Link className="font-semibold text-teal-900 underline underline-offset-4" to="/">Kembali ke beranda publik</Link>.</p>
    </div>
  )
}

export const routes: RouteObject[] = [
  { path: '/masuk', element: withPublic(<LoginPage />) },
]
