import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ChevronRight, Menu, X } from 'lucide-react'
import { BrandMark, TumpalRule } from '@/components/brand'
import { cn } from '@/components/ui/utils'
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
  const location = useLocation()
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null)
  const menuOpen = openMenuPath === location.pathname
  const closeMenu = () => setOpenMenuPath(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const cta = profile ? homePathUntukRole(profile.role) : '/masuk'

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpenMenuPath(null); menuButtonRef.current?.focus() }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  return (
    <div className="paper-surface flex min-h-screen flex-col text-ink">
      <a className="skip-link" href="#konten">Lewati ke konten</a>
      <header className="sticky top-0 z-40 border-b border-plum-100/80 bg-paper/85 backdrop-blur-xl">
        <TumpalRule className="h-1 w-full text-plum-700" />
        <div className="mx-auto flex min-h-[4.4rem] max-w-screen-2xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            aria-label="LADESA — beranda"
            className="group flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            <BrandMark className="transition-transform duration-300 ease-out group-hover:-rotate-6 group-hover:scale-105" />
            <span className="flex flex-col leading-none">
              <span className="font-display text-[1.35rem] font-extrabold tracking-[-0.03em] text-plum-900">LADESA</span>
              <span className="mt-1 hidden text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-slate-500 sm:block">
                Desa Sumbermakmur
              </span>
            </span>
          </Link>

          <nav aria-label="Navigasi publik" className="ml-auto hidden items-center gap-0.5 rounded-full border border-plum-100 bg-white/70 p-1 lg:flex">
            {links.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3.5 py-2 text-sm font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800',
                    isActive ? 'bg-teal-700 text-white' : 'text-slate-700 hover:bg-plum-50 hover:text-plum-900',
                  )
                }
              >
                {({ isActive }) => <span aria-current={isActive ? 'page' : undefined}>{label}</span>}
              </NavLink>
            ))}
          </nav>

          <Link
            to={cta}
            className="ml-auto inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-teal-700 px-4 text-sm font-semibold text-white transition-[background-color,transform] duration-200 hover:bg-teal-800 active:scale-[0.97] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800 sm:px-5 lg:ml-3"
          >
            {loading ? 'Memuat…' : profile ? 'Dasbor' : 'Masuk'}
          </Link>

          <button
            ref={menuButtonRef}
            type="button"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-plum-200 bg-white/80 text-plum-900 transition-colors hover:bg-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800 lg:hidden"
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={menuOpen}
            aria-controls="public-mobile-navigation"
            onClick={() => setOpenMenuPath((current) => (current === location.pathname ? null : location.pathname))}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>

        {menuOpen && (
          <div
            className="animate-fade fixed inset-0 top-0 z-30 bg-plum-950/45 backdrop-blur-[2px] lg:hidden"
            aria-hidden="true"
            onClick={() => { closeMenu(); menuButtonRef.current?.focus() }}
          />
        )}
        <nav
          id="public-mobile-navigation"
          aria-label="Menu publik"
          aria-hidden={!menuOpen}
          {...(!menuOpen ? { inert: '' } : {})}
          className={cn(
            'absolute inset-x-0 top-full z-40 border-b border-plum-100 bg-paper p-4 shadow-[var(--shadow-float)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] lg:hidden',
            menuOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3 opacity-0',
          )}
        >
          <div className="mx-auto grid max-w-screen-2xl gap-1">
            {links.map(({ to, label, end }, index) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={closeMenu}
                style={{ '--delay': `${index * 35}ms` } as React.CSSProperties}
                className={({ isActive }) =>
                  cn(
                    'animate-rise flex min-h-12 items-center justify-between rounded-xl px-4 text-base font-semibold transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800',
                    isActive ? 'bg-teal-700 text-white' : 'text-slate-800 hover:bg-plum-50',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span aria-current={isActive ? 'page' : undefined}>{label}</span>
                    <ChevronRight aria-hidden="true" className="size-4 opacity-60" />
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main id="konten" tabIndex={-1} className="mx-auto w-full max-w-screen-2xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div key={location.pathname} className="page-enter">{children}</div>
      </main>

      <footer className="relative mt-10 overflow-hidden bg-plum-950 text-plum-100">
        <TumpalRule className="h-2 w-full text-saffron-500" />
        <div className="pointer-events-none absolute -right-16 -bottom-24 size-72 text-plum-800/50" aria-hidden="true">
          <div className="zoom-etch size-full" />
        </div>
        <div className="relative mx-auto grid max-w-screen-2xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:px-8">
          <div>
            <div className="flex items-center gap-3">
              <BrandMark className="bg-white/10" />
              <span className="font-display text-2xl font-extrabold tracking-tight text-white">LADESA</span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-6 text-plum-200">
              Portal layanan administrasi Desa Sumbermakmur — surat, pengaduan, bantuan sosial, dan peminjaman aset dalam satu alur yang dapat dilacak.
            </p>
          </div>
          <div className="text-sm leading-6 text-plum-200 lg:text-right">
            <p className="font-semibold text-white">Desa Sumbermakmur — Kec. Sukamaju — Kab. Cendana</p>
            <p className="mt-1">Data simulasi - Desa Sumbermakmur (fiktif)</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
