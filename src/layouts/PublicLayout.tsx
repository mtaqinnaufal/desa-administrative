import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { homePathUntukRole } from '@/lib/status'

const links = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/layanan', label: 'Layanan' },
  { to: '/bansos', label: 'Bansos' },
  { to: '/aset', label: 'Aset' },
  { to: '/verifikasi', label: 'Verifikasi' },
  { to: '/lacak', label: 'Lacak' },
]

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const cta = profile ? homePathUntukRole(profile.role) : '/masuk'

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenuOpen(false); menuButtonRef.current?.focus() }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a className="skip-link" href="#konten">Lewati ke konten</a>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-screen-2xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg font-bold tracking-tight text-teal-950"><span className="grid size-9 place-items-center rounded-xl bg-teal-800 text-white">L</span><span>LADESA</span></Link>
          <nav aria-label="Navigasi publik" className="ml-auto hidden items-center gap-1 lg:flex">
            {links.map(({ to, label, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? 'bg-teal-50 text-teal-900' : 'text-slate-700 hover:bg-slate-100'}`}>{({ isActive }) => <span aria-current={isActive ? 'page' : undefined}>{label}</span>}</NavLink>)}
          </nav>
          <Link to={cta} className="ml-auto inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-teal-800 px-4 text-sm font-semibold text-white hover:bg-teal-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 lg:ml-3">{loading ? '…' : profile ? 'Dasbor' : 'Masuk'}</Link>
          <button ref={menuButtonRef} type="button" className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-800 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 lg:hidden" aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'} aria-expanded={menuOpen} aria-controls="public-mobile-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}</button>
        </div>
        {menuOpen && <div className="fixed inset-0 top-16 z-30 bg-slate-950/40 lg:hidden" aria-hidden="true" onClick={() => { setMenuOpen(false); menuButtonRef.current?.focus() }} />}
        <nav id="public-mobile-navigation" aria-label="Menu publik" aria-hidden={!menuOpen} {...(!menuOpen ? { inert: '' } : {})} className={`absolute inset-x-0 top-16 z-40 border-b border-slate-200 bg-white p-4 shadow-lg transition-[opacity,transform] lg:hidden ${menuOpen ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0 pointer-events-none'}`}>
          <div className="mx-auto grid max-w-screen-2xl gap-1">
            {links.map(({ to, label, end }) => <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)} className={({ isActive }) => `flex min-h-11 items-center rounded-xl px-3 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 ${isActive ? 'bg-teal-50 text-teal-900' : 'text-slate-700 hover:bg-slate-100'}`}>{({ isActive }) => <span aria-current={isActive ? 'page' : undefined}>{label}</span>}</NavLink>)}
          </div>
        </nav>
      </header>
      <main id="konten" tabIndex={-1} className="mx-auto w-full max-w-screen-2xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      <footer className="border-t border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-600">
        <p className="font-semibold text-slate-800">Desa Sumbermakmur · Kec. Sukamaju · Kab. Cendana</p>
        <p className="mt-1">Data simulasi — Desa Sumbermakmur (fiktif)</p>
      </footer>
    </div>
  )
}
