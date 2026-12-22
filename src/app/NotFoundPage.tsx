import { Link } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { homePathUntukRole } from '@/lib/status'

export function NotFoundPage() {
  const { profile } = useAuth()
  const home = profile ? homePathUntukRole(profile.role) : '/'
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-start justify-center px-4 py-12">
      <p className="eyebrow">404 · Halaman tidak ditemukan</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Halaman ini belum tersedia</h1>
      <p className="mt-3 max-w-xl text-slate-600">Periksa kembali alamat yang dibuka atau kembali ke beranda.</p>
      <Link className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-teal-800 px-5 font-semibold text-white hover:bg-teal-900" to={home}>Kembali ke beranda</Link>
    </main>
  )
}
