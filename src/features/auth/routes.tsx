import { useState } from 'react'
import type { CSSProperties } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Link, Navigate, useLocation } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { Alert, Button, Card, Field, Input } from '@/components/ui'
import { useAuth } from '@/lib/auth'
import { env, isEnvConfigured } from '@/lib/env'
import { extractErrorMessage } from '@/lib/errors'
import { homePathUntukRole } from '@/lib/status'
import { withPublic } from '@/app/guards'
import { AppIcon } from '@/components/icons'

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

const quickIcons = ['user', 'shield-check', 'landmark', 'shield'] as const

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
    <div className="login-layout mx-auto grid w-full max-w-6xl gap-3 sm:gap-4 lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch">
      <section className="hero-field relative hidden flex-col justify-between overflow-hidden rounded-3xl p-8 text-white lg:order-1 lg:flex">
        <img
          src="/images/sumbermakmur-hero.webp"
          alt=""
          width="1344"
          height="756"
          className="absolute inset-0 size-full object-cover object-[72%_50%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-b from-[#06241a]/82 via-[#06241a]/12 to-[#06241a]/84"
        />
        <div className="relative">
          <h1 className="text-3xl font-extrabold leading-tight">Selamat datang di LADESA</h1>
          <p className="mt-3 max-w-sm leading-7 text-emerald-50/90">
            Ajukan layanan dan pantau perkembangannya dengan akun Anda.
          </p>
        </div>
        <div className="relative border-t border-white/20 pt-4">
          <p className="text-sm font-semibold text-white">Desa Sumbermakmur</p>
          <p className="text-xs text-emerald-50/80">Kec. Sukamaju · Kab. Cendana</p>
          <div className="mt-3 flex items-start gap-2.5 text-xs leading-5 text-emerald-50/85">
            <AppIcon name="shield-check" className="mt-0.5 size-4 shrink-0 text-amber-300" />
            <p>Semua data di aplikasi ini fiktif. Kredensial demo dibagikan melalui kanal resmi.</p>
          </div>
        </div>
      </section>

      <Card className="login-card shadow-[var(--shadow-float)] flex flex-col justify-center p-4 sm:p-6 lg:order-2 lg:p-7">
        <div>
          <p className="login-kicker text-xs font-bold uppercase tracking-[0.14em] text-plum-600">Layanan administrasi desa</p>
          <h2 className="login-title mt-1.5 text-2xl font-bold tracking-tight text-plum-950 sm:text-[1.75rem]">Masuk dengan email</h2>
          <p className="login-description mt-1 text-sm leading-6 text-slate-600">Email dan kata sandi akun LADESA Anda.</p>
        </div>

        {!isEnvConfigured && (
          <Alert className="mt-4" tone="error" title="Konfigurasi Supabase belum tersedia">
            Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di <code>.env.local</code>, lalu muat ulang aplikasi.
          </Alert>
        )}
        {submitError && (
          <Alert className="mt-4" tone="error" title="Tidak dapat masuk" aria-live="assertive">
            {submitError}
          </Alert>
        )}

        <form className="login-form mt-3 grid gap-2.5 sm:mt-4 sm:gap-3.5" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Field label="Email" required error={errors.email?.message}>
            <Input type="email" autoComplete="username" inputMode="email" placeholder="nama@ladesa.demo" {...register('email')} disabled={!isEnvConfigured || isSubmitting || Boolean(busyEmail)} />
          </Field>
          <Field label="Kata sandi" required error={errors.password?.message}>
            <Input type="password" autoComplete="current-password" {...register('password')} disabled={!isEnvConfigured || isSubmitting || Boolean(busyEmail)} />
          </Field>
          <Button type="submit" size="lg" className="mt-0.5 w-full" loading={isSubmitting || Boolean(busyEmail)} disabled={!isEnvConfigured || isSubmitting || Boolean(busyEmail)}>
            Masuk <AppIcon name="arrow-right" className="size-4" />
          </Button>
        </form>

        <div className="login-divider my-3 flex items-center gap-3 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-slate-500 sm:my-4">
          <span className="h-px flex-1 bg-plum-100" />
          atau masuk cepat
          <span className="h-px flex-1 bg-plum-100" />
        </div>

        <div className="login-quick-grid grid grid-cols-2 gap-2">
          {quickAccounts.map((account, index) => {
            const busy = busyEmail === account.email
            return (
              <button
                key={account.email}
                type="button"
                disabled={!isEnvConfigured || Boolean(busyEmail) || isSubmitting}
                style={{ '--delay': `${index * 55}ms` } as CSSProperties}
                className="animate-rise group flex min-h-12 items-center gap-2 rounded-xl border border-plum-200 bg-white p-2.5 text-left transition-[border-color,background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-plum-300 hover:bg-plum-50/50 hover:shadow-[var(--shadow-float)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800 sm:min-h-14 sm:items-start sm:gap-2.5 sm:p-3"
                onClick={() => {
                  if (!env.demoPassword) {
                    setSubmitError('Kata sandi demo belum dikonfigurasi. Isi VITE_DEMO_PASSWORD di .env.local.')
                    return
                  }
                  setValue('email', account.email, { shouldValidate: true })
                  void performLogin(account.email, env.demoPassword)
                }}
              >
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-plum-800 transition-colors group-hover:bg-amber-200 sm:size-8">
                  {busy ? <AppIcon name="loader" className="size-4 animate-spin" /> : <AppIcon name={quickIcons[index]} className="size-4" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold leading-tight text-plum-950">{account.label}</span>
                  <span className="login-account-detail mt-0.5 hidden truncate text-xs text-slate-600 sm:block">{account.detail}</span>
                </span>
              </button>
            )
          })}
        </div>
        {!env.demoPassword && (
          <p className="mt-3 text-sm text-amber-800" role="status">
            Masuk cepat memerlukan <code>VITE_DEMO_PASSWORD</code> di konfigurasi lokal.
          </p>
        )}

        <details className="login-secondary group mt-2 rounded-xl border border-plum-100 bg-plum-50/40 px-3.5 py-2 sm:mt-3 sm:py-2.5">
          <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold text-plum-900 sm:text-sm">
            Akun demo lainnya
            <span aria-hidden="true" className="text-xs text-slate-500 transition-transform group-open:rotate-180">▾</span>
          </summary>
          <ul className="mt-2.5 grid gap-2 text-sm text-slate-700">
            {secondaryAccounts.map((account) => (
              <li key={account.email} className="rounded-lg border border-plum-100 bg-white p-3">
                <span className="font-semibold text-plum-950">{account.name}</span>
                <span className="block text-slate-600">{account.role}</span>
                <span className="mt-0.5 block break-all font-mono text-xs text-slate-600">{account.email}</span>
              </li>
            ))}
          </ul>
        </details>

        <div className="login-mobile-notes mt-3 grid gap-1.5 border-t border-plum-100 pt-2.5 text-[0.68rem] leading-4 text-slate-600 lg:hidden">
          <p className="flex items-center gap-2"><AppIcon name="check-circle" className="size-3.5 shrink-0 text-plum-600" />4 modul layanan · Alur RT → RW → Pusat · Lacak via kode resi</p>
          <p className="flex items-start gap-2"><AppIcon name="shield-check" className="mt-0.5 size-3.5 shrink-0 text-plum-600" />Semua data di aplikasi ini fiktif. Kredensial demo dibagikan melalui kanal resmi.</p>
        </div>

        <p className="login-back-link mt-2 text-center text-xs text-slate-600">
          Belum menemukan halaman?{' '}
          <Link className="font-semibold text-plum-800 underline decoration-plum-300 underline-offset-4 hover:text-plum-950" to="/">
            Kembali ke beranda publik
          </Link>
          .
        </p>
      </Card>
    </div>
  )
}

export const routes: RouteObject[] = [
  { path: '/masuk', element: withPublic(<LoginPage />) },
]
