import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { TumpalRule } from '@/components/brand'
import { useAuth } from '@/lib/auth'
import { homePathUntukRole } from '@/lib/status'

export function NotFoundPage() {
  const { profile } = useAuth()
  const home = profile ? homePathUntukRole(profile.role) : '/'
  return (
    <main className="paper-surface relative mx-auto flex min-h-[70vh] max-w-3xl flex-col items-start justify-center overflow-hidden px-4 py-12 sm:px-6">
      <div aria-hidden="true" className="hero-field pointer-events-none absolute -top-24 right-0 size-64 rounded-full opacity-90 blur-3xl" />
      <div className="relative">
        <TumpalRule className="mb-4 h-1.5 w-14 text-amber-500" />
        <p className="font-display text-6xl font-extrabold tracking-tight text-plum-200 sm:text-8xl" aria-hidden="true">404</p>
        <p className="eyebrow mt-2">Halaman tidak ditemukan</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-plum-950 sm:text-4xl">Halaman ini belum tersedia</h1>
        <p className="mt-3 max-w-xl leading-7 text-slate-600">Periksa kembali alamat yang dibuka atau kembali ke beranda.</p>
        <Link
          className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-teal-700 px-5 text-sm font-semibold text-white transition-[background-color,transform] hover:bg-teal-800 active:scale-[0.97] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          to={home}
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Kembali ke beranda
        </Link>
      </div>
    </main>
  )
}
