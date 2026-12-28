import { useEffect, useRef, useState } from 'react'
import { AppIcon } from '@/components/icons'
import { Link, useLocation } from 'react-router-dom'
import { BrandMark } from '@/components/brand'
import { cn } from '@/components/ui/utils'
import { useAuth } from '@/lib/auth'
import { homePathUntukRole } from '@/lib/status'

const links = [
  { to: '/', label: 'Beranda' },
  { to: '/#surat', label: 'Layanan Surat' },
  { to: '/#pengaduan', label: 'Pengaduan' },
  { to: '/#syarat', label: 'Syarat Berkas' },
]
const more = [
  { to: '/layanan', label: 'Semua layanan' },
  { to: '/bansos', label: 'Bansos' },
  { to: '/aset', label: 'Aset desa' },
  { to: '/verifikasi', label: 'Verifikasi surat' },
  { to: '/lacak', label: 'Lacak pengajuan' },
]

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth()
  const location = useLocation()
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null)
  const menuOpen = openMenuPath === location.pathname
  const closeMenu = () => setOpenMenuPath(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const cta = profile ? homePathUntukRole(profile.role) : '/masuk'
  const compact = location.pathname === '/masuk'

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuPath(null)
        menuButtonRef.current?.focus()
      }
    }
    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && !menuButtonRef.current?.closest('header')?.contains(event.target)) {
        setOpenMenuPath(null)
      }
    }
    window.addEventListener('pointerdown', closeOutside)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', closeOutside)
    }
  }, [menuOpen])

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    const target = document.getElementById(location.hash.slice(1))
    target?.focus({ preventScroll: true })
    if (
      target &&
      target.getBoundingClientRect().top >= 84 &&
      target.getBoundingClientRect().bottom <= window.innerHeight
    )
      return
    const region = target?.closest('.action-panel') ?? target
    region?.scrollIntoView({ block: 'start' })
  }, [location])

  const navLinks = (mobile: boolean) =>
    (mobile ? [...links, ...more] : links).map(({ to, label }) => (
      <Link
        key={to}
        to={to}
        onClick={closeMenu}
        aria-current={location.pathname + location.hash === to ? 'page' : undefined}
      >
        {label}
      </Link>
    ))

  return (
    <div className="portal flex min-h-screen flex-col text-ink">
      <a className="skip-link" href="#konten">
        Lewati ke konten
      </a>
      <header className="portal-nav glass sticky top-0 z-40">
        <div className="portal-width flex min-h-18 items-center gap-3">
          <Link to="/" aria-label="LADESA — beranda" onClick={closeMenu} className="flex items-center gap-2.5">
            <BrandMark />
            <span className="grid gap-1 leading-none text-primary">
              <strong className="text-xl leading-none font-extrabold tracking-tight">LADESA</strong>
              <span className="hidden text-xs font-semibold sm:block">Desa Sumbermakmur</span>
            </span>
          </Link>
          <nav aria-label="Navigasi publik" className="portal-links mx-auto hidden lg:flex">
            {navLinks(false)}
          </nav>
          {!compact && (
            <Link className="ticket-link ml-auto lg:ml-0" to="/#tiket" onClick={closeMenu}>
              <AppIcon name="search" className="hidden size-4 sm:block" aria-hidden="true" />
              Cek Tiket
            </Link>
          )}
          <Link
            to={compact ? '/lacak' : cta}
            className={cn('portal-cta', compact && 'ml-auto')}
            onClick={closeMenu}
          >
            {compact ? 'Cek Tiket' : loading ? 'Memuat…' : profile ? 'Dasbor' : 'Masuk'}
            <AppIcon name="arrow-right" className="hidden size-4 sm:block" aria-hidden="true" />
          </Link>
          <button
            ref={menuButtonRef}
            type="button"
            className="grid size-12 place-items-center rounded-xl text-primary hover:bg-plum-50 lg:hidden"
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={menuOpen}
            aria-controls="public-mobile-navigation"
            onClick={() => setOpenMenuPath(menuOpen ? null : location.pathname)}
          >
            <AppIcon name={menuOpen ? 'close' : 'menu'} aria-hidden="true" />
          </button>
        </div>
        <nav
          id="public-mobile-navigation"
          aria-label="Menu publik"
          hidden={!menuOpen}
          className="portal-links absolute inset-x-0 top-full max-h-[75dvh] overflow-auto rounded-b-2xl bg-white p-4 shadow-lg lg:hidden"
          onBlur={(event) => {
            if (
              !event.currentTarget.contains(event.relatedTarget) &&
              event.relatedTarget !== menuButtonRef.current
            )
              closeMenu()
          }}
        >
          {navLinks(true)}
        </nav>
      </header>

      <main
        id="konten"
        tabIndex={-1}
        className={cn(
          'portal-width flex-1',
          compact ? 'flex items-center py-3 sm:py-4 lg:py-5' : location.pathname === '/' ? '' : 'py-8 lg:py-10',
          compact && 'login-main',
        )}
      >
        <div key={location.pathname} className={cn(compact && 'w-full')}>
          {children}
        </div>
      </main>

      {!compact && (
        <footer className="relative mt-10 overflow-hidden bg-plum-950 text-plum-100">
          <div className="portal-width grid gap-8 py-10 lg:grid-cols-2 lg:items-center">
            <div>
              <div className="flex items-center gap-3">
                <BrandMark className="bg-white/10" />
                <span className="font-display text-2xl font-extrabold tracking-tight text-white">LADESA</span>
              </div>
              <p className="mt-4 max-w-md text-sm leading-6 text-plum-200">
                Portal layanan administrasi Desa Sumbermakmur — surat, pengaduan, bantuan sosial, dan peminjaman
                aset dalam satu alur yang dapat dilacak.
              </p>
            </div>
            <div className="text-sm leading-6 text-plum-200 lg:text-right">
              <nav
                aria-label="Tautan layanan"
                className="mb-5 flex flex-wrap gap-x-5 gap-y-3 font-semibold text-white lg:justify-end"
              >
                {more.map(({ to, label }) => (
                  <Link key={to} to={to} className="hover:underline">
                    {label}
                  </Link>
                ))}
              </nav>
              <p className="font-semibold text-white">Desa Sumbermakmur — Kec. Sukamaju — Kab. Cendana</p>
              <p className="mt-1">Data simulasi - Desa Sumbermakmur (fiktif)</p>
            </div>
          </div>
        </footer>
      )}
    </div>
  )
}
