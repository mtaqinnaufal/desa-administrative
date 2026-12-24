import { useState } from 'react'
import type { CSSProperties } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Link, Navigate, useLocation } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { ArrowRight, Building2, Fingerprint, Landmark, LoaderCircle, ShieldCheck, UserRound } from 'lucide-react'
import { Alert, Button, Card, Field, Input } from '@/components/ui'
import { BrandMark, TumpalRule, VillageSeal } from '@/components/brand'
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

const quickIcons = [UserRound, ShieldCheck, Building2, Landmark]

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
    <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr] lg:items-stretch">
      <section className="hero-field relative flex flex-col justify-between overflow-hidden rounded-[1.75rem] p-7 text-white sm:p-10">
        <div aria-hidden="true" className="zoom-etch pointer-events-none absolute inset-0 opacity-45" />
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 -left-20 size-72 rounded-full bg-hibiscus-500/20 blur-3xl" />
        <VillageSeal className="pointer-events-none absolute -right-16 -bottom-16 w-64 text-amber-300/25 mix-blend-screen" />

        <div className="relative">
          <Link
            to="/"
            className="inline-flex items-center gap-3 rounded-xl focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            <BrandMark className="bg-white/10" />
            <span className="font-display text-2xl font-extrabold tracking-tight text-white">LADESA</span>
          </Link>
        </div>

        <div className="relative my-10 max-w-md">
          <TumpalRule className="mb-4 h-1.5 w-14 text-amber-400" />
          <h1 className="font-display text-[2.35rem] leading-[0.98] font-extrabold tracking-[-0.035em] text-white sm:text-5xl">
            Masuk ke LADESA
          </h1>
          <p className="mt-4 text-base leading-7 text-plum-100">
            Gunakan akun demo untuk melihat layanan dan alur sesuai peran. Sesi Anda tersimpan dengan aman di perangkat ini.
          </p>
          <div className="mt-7 flex flex-wrap gap-2 text-xs font-semibold text-plum-100">
            {['4 modul layanan', 'Alur RT → RW → Pusat', 'Lacak via kode resi'].map((item) => (
              <span key={item} className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur-sm">
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="relative flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 text-sm leading-6 text-plum-50 backdrop-blur-sm">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-amber-300" />
          <p>Semua data di aplikasi ini fiktif. Kredensial demo dibagikan melalui kanal resmi.</p>
        </div>
      </section>

      <Card className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
        <div>
          <p className="eyebrow">Layanan administrasi desa</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-plum-950 sm:text-3xl">Masuk dengan email</h2>
          <p className="mt-1.5 text-sm leading-6 text-slate-600">Email dan kata sandi akun LADESA Anda.</p>
        </div>

        {!isEnvConfigured && (
          <Alert className="mt-5" tone="error" title="Konfigurasi Supabase belum tersedia">
            Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di <code>.env.local</code>, lalu muat ulang aplikasi.
          </Alert>
        )}
        {submitError && (
          <Alert className="mt-5" tone="error" title="Tidak dapat masuk" aria-live="assertive">
            {submitError}
          </Alert>
        )}

        <form className="mt-5 grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Field label="Email" required error={errors.email?.message}>
            <Input type="email" autoComplete="username" inputMode="email" placeholder="nama@ladesa.demo" {...register('email')} disabled={!isEnvConfigured || isSubmitting || Boolean(busyEmail)} />
          </Field>
          <Field label="Kata sandi" required error={errors.password?.message}>
            <Input type="password" autoComplete="current-password" {...register('password')} disabled={!isEnvConfigured || isSubmitting || Boolean(busyEmail)} />
          </Field>
          <Button type="submit" size="lg" className="mt-1 w-full" loading={isSubmitting || Boolean(busyEmail)} disabled={!isEnvConfigured || isSubmitting || Boolean(busyEmail)}>
            Masuk <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-slate-500">
          <span className="h-px flex-1 bg-plum-100" />
          atau masuk cepat
          <span className="h-px flex-1 bg-plum-100" />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {quickAccounts.map((account, index) => {
            const Icon = quickIcons[index] ?? Fingerprint
            const busy = busyEmail === account.email
            return (
              <button
                key={account.email}
                type="button"
                disabled={!isEnvConfigured || Boolean(busyEmail) || isSubmitting}
                style={{ '--delay': `${index * 55}ms` } as CSSProperties}
                className="animate-rise group flex min-h-16 items-start gap-3 rounded-2xl border border-plum-200 bg-white p-3.5 text-left transition-[border-color,background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-plum-300 hover:bg-plum-50/50 hover:shadow-[var(--shadow-float)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                onClick={() => {
                  if (!env.demoPassword) {
                    setSubmitError('Kata sandi demo belum dikonfigurasi. Isi VITE_DEMO_PASSWORD di .env.local.')
                    return
                  }
                  setValue('email', account.email, { shouldValidate: true })
                  void performLogin(account.email, env.demoPassword)
                }}
              >
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-plum-800 transition-colors group-hover:bg-amber-200">
                  {busy ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Icon aria-hidden="true" className="size-4" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-plum-950">Masuk sebagai {account.label}</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-600">{account.detail}</span>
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

        <details className="group mt-6 rounded-2xl border border-plum-100 bg-plum-50/40 px-4 py-3">
          <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 font-semibold text-plum-900">
            Akun demo lainnya
            <span aria-hidden="true" className="text-xs text-slate-500 transition-transform group-open:rotate-180">▾</span>
          </summary>
          <ul className="mt-3 grid gap-2 text-sm text-slate-700">
            {secondaryAccounts.map((account) => (
              <li key={account.email} className="rounded-xl border border-plum-100 bg-white p-3">
                <span className="font-semibold text-plum-950">{account.name}</span>
                <span className="block text-slate-600">{account.role}</span>
                <span className="mt-0.5 block break-all font-mono text-xs text-slate-600">{account.email}</span>
              </li>
            ))}
          </ul>
        </details>
      </Card>

      <p className="text-sm text-slate-600 lg:col-span-2">
        Belum menemukan halaman?{' '}
        <Link className="font-semibold text-plum-800 underline decoration-plum-300 underline-offset-4 hover:text-plum-950" to="/">
          Kembali ke beranda publik
        </Link>
        .
      </p>
    </div>
  )
}

export const routes: RouteObject[] = [
  { path: '/masuk', element: withPublic(<LoginPage />) },
]
