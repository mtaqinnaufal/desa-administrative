import { ReceiptDialog } from '@/components/workflow/ReceiptDialog'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { BrandMark } from '@/components/brand'
import { ConfirmDialog } from '@/components/ui'
import { cn } from '@/components/ui/utils'
import { useAuth } from '@/lib/auth'
import type { UserRole } from '@/types/domain'
import { NAV_BY_ROLE } from '@/app/navigation'
import { AppIcon } from '@/components/icons'

const roleLabels: Record<UserRole, string> = {
  warga: 'Warga', admin_rt: 'Admin RT', admin_rw: 'Admin RW', admin_pusat: 'Admin Pusat',
}

function namaWilayah(kode?: string, nama?: string): string {
  if (!kode) return ''
  if (!nama || nama === kode) return kode
  return `${kode} · ${nama}`
}

function wilayahAktif(profile: NonNullable<ReturnType<typeof useAuth>['profile']>): string {
  if (profile.role === 'admin_pusat') return 'Seluruh desa'
  if (profile.role === 'admin_rw') return namaWilayah(profile.rw?.kode, profile.rw?.nama) || 'Wilayah RW'
  if (profile.role === 'admin_rt') {
    const rt = namaWilayah(profile.rt?.kode, profile.rt?.nama) || 'Wilayah RT'
    return profile.rw?.kode ? `${rt} / ${profile.rw.kode}` : rt
  }
  return namaWilayah(profile.rt?.kode, profile.rt?.nama) || 'Desa Sumbermakmur'
}

function initialsOf(name?: string) {
  if (!name) return 'L'
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')
}

export function RoleShell({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth()
  const location = useLocation()
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null)
  const menuOpen = openMenuPath === location.pathname
  const closeMenu = () => setOpenMenuPath(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuPath(null)
        menuButtonRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const nav = profile ? NAV_BY_ROLE[profile.role] : []
  const home = profile ? NAV_BY_ROLE[profile.role][0].to : '/'
  const profileLabel = profile ? `${roleLabels[profile.role]} · ${wilayahAktif(profile)}` : 'Memuat profil'

  const logout = async () => {
    setLoggingOut(true)
    try {
      await signOut()
      window.location.assign('/masuk')
    } finally {
      setLoggingOut(false)
    }
  }

  const profileSummary = (compact = false) => (
    <div className={cn('flex min-w-0 items-center gap-2.5', compact && 'rounded-xl bg-plum-50/70 p-3')}>
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-plum-900" aria-hidden="true">
        {initialsOf(profile?.nama_lengkap)}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-plum-950">{profile?.nama_lengkap ?? 'LADESA'}</p>
        <p className="truncate text-xs text-slate-600">{profileLabel}</p>
      </div>
    </div>
  )

  return (
    <div className="workspace paper-surface flex min-h-screen flex-col text-ink">
      <a className="skip-link" href="#konten">Lewati ke konten</a>

      <header className="glass sticky top-0 z-40">
        <div className="mx-auto flex min-h-16 max-w-[1280px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to={home}
            aria-label="LADESA — portal layanan"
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

          <nav aria-label="Navigasi utama" className="ml-auto hidden items-center gap-0.5 lg:flex">
            {nav.map(({ to, label, icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex min-h-12 items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800 xl:px-3',
                    isActive ? 'bg-primary text-white' : 'text-slate-700 hover:bg-plum-50 hover:text-plum-900',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {icon && <AppIcon name={icon} className="hidden size-4 shrink-0 xl:block" />}
                    <span aria-current={isActive ? 'page' : undefined}>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:ml-3">
            <div className="hidden max-w-[15rem] lg:block">{profileSummary()}</div>
            <button
              type="button"
              className="hidden min-h-11 items-center gap-2 rounded-xl border border-plum-200 bg-white/80 px-3.5 text-sm font-semibold text-plum-800 transition-colors hover:border-plum-300 hover:bg-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800 lg:inline-flex"
              onClick={() => setConfirmOpen(true)}
            >
              <AppIcon name="log-out" aria-hidden="true" className="size-4" />
              Keluar
            </button>
            <button
              ref={menuButtonRef}
              type="button"
              className="grid size-11 shrink-0 place-items-center rounded-xl border border-plum-200 bg-white/80 text-plum-900 transition-colors hover:bg-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800 lg:hidden"
              aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setOpenMenuPath((current) => (current === location.pathname ? null : location.pathname))}
            >
              {menuOpen ? <AppIcon name="close" aria-hidden="true" /> : <AppIcon name="menu" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            className="animate-fade fixed inset-0 top-0 z-30 bg-plum-950/55 backdrop-blur-[2px] lg:hidden"
            aria-hidden="true"
            onClick={() => { closeMenu(); menuButtonRef.current?.focus() }}
          />
        )}
        <nav
          id="mobile-navigation"
          aria-label="Menu ponsel"
          aria-hidden={!menuOpen}
          {...(!menuOpen ? { inert: '' } : {})}
          className={cn(
            'absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-plum-100 bg-paper p-4 shadow-[var(--shadow-float)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] lg:hidden',
            menuOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3 opacity-0',
          )}
        >
          <div className="mx-auto grid max-w-[1280px] gap-3">
            {profileSummary(true)}
            <div className="grid gap-1">
              {nav.map(({ to, label, icon, end }, index) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={closeMenu}
                  style={{ '--delay': `${index * 35}ms` } as React.CSSProperties}
                  className={({ isActive }) =>
                    cn(
                      'animate-rise flex min-h-12 items-center justify-between gap-3 rounded-xl px-4 text-base font-semibold transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800',
                      isActive ? 'bg-plum-100/80 text-plum-900' : 'text-slate-800 hover:bg-plum-50',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="inline-flex items-center gap-3">
                        {icon && <AppIcon name={icon} className="size-5 shrink-0" />}
                        <span aria-current={isActive ? 'page' : undefined}>{label}</span>
                      </span>
                      <AppIcon name="chevron-right" aria-hidden="true" className="size-4 opacity-60" />
                    </>
                  )}
                </NavLink>
              ))}
            </div>
            <button
              type="button"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-plum-200 bg-white px-4 text-sm font-semibold text-plum-800 transition-colors hover:border-plum-300 hover:bg-plum-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800"
              onClick={() => { closeMenu(); setConfirmOpen(true) }}
            >
              <AppIcon name="log-out" aria-hidden="true" className="size-4" />
              Keluar
            </button>
          </div>
        </nav>
      </header>

      <main id="konten" tabIndex={-1} className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div key={location.pathname} className={cn('page-enter', ['/app', '/admin', '/pusat'].includes(location.pathname) && 'dashboard',
          location.pathname === '/app/surat/baru' && 'letter-request',
          location.pathname.endsWith('/daftar') && 'benefit-request')}>{children}</div>
      </main>

      {profile?.role === 'warga' && <ReceiptDialog />}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Keluar dari LADESA?"
        description="Sesi Anda akan diakhiri dan Anda kembali ke halaman masuk."
        confirmLabel="Keluar"
        variant="danger"
        loading={loggingOut}
        onConfirm={logout}
      />
    </div>
  )
}
