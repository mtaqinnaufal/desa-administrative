import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { LogOut, Menu, X } from 'lucide-react'
import { BrandMark, VillageSeal } from '@/components/brand'
import { ConfirmDialog } from '@/components/ui'
import { cn } from '@/components/ui/utils'
import { useAuth } from '@/lib/auth'
import type { UserRole } from '@/types/domain'
import { NAV_BY_ROLE } from '@/app/navigation'

const roleLabels: Record<UserRole, string> = {
  warga: 'Warga', admin_rt: 'Admin RT', admin_rw: 'Admin RW', admin_pusat: 'Admin Pusat',
}

function wilayahAktif(profile: NonNullable<ReturnType<typeof useAuth>['profile']>): string {
  if (profile.role === 'admin_pusat') return 'Seluruh desa'
  if (profile.role === 'admin_rw') return profile.rw ? `${profile.rw.kode} · ${profile.rw.nama}` : 'Wilayah RW'
  if (profile.role === 'admin_rt') {
    const rt = profile.rt ? `${profile.rt.kode} · ${profile.rt.nama}` : 'Wilayah RT'
    return profile.rw ? `${rt} / ${profile.rw.kode}` : rt
  }
  return profile.rt ? `${profile.rt.kode} · ${profile.rt.nama}` : 'Desa Sumbermakmur'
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

  const navigation = (mobile = false) => (
    <nav aria-label="Navigasi utama" className="grid gap-1">
      {nav.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => mobile && closeMenu()}
          className={({ isActive }) =>
            cn(
              'flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-[background-color,color,transform] duration-200 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-amber-300',
              isActive
                ? 'bg-amber-400 text-plum-950 shadow-[0_8px_20px_-14px_rgb(0_0_0/70%)]'
                : 'text-plum-100/85 hover:bg-white/10 hover:text-white',
            )
          }
        >
          {({ isActive }) => (
            <>
              {Icon && <Icon aria-hidden="true" className="size-5 shrink-0" />}
              <span aria-current={isActive ? 'page' : undefined}>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )

  const logout = async () => {
    setLoggingOut(true)
    try {
      await signOut()
      window.location.assign('/masuk')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="paper-surface min-h-screen text-ink">
      <a className="skip-link" href="#konten">Lewati ke konten</a>
      <div className="min-h-screen lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-screen flex-col overflow-hidden bg-plum-900 p-4 text-plum-100 lg:flex">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-amber-400" />
          <VillageSeal className="pointer-events-none absolute -right-16 -bottom-16 size-56 text-plum-700/45" />
          <Link
            to={profile ? NAV_BY_ROLE[profile.role][0].to : '/'}
            className="relative mb-8 flex items-center gap-3 rounded-xl p-2 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            <BrandMark className="bg-white/10" />
            <span className="flex flex-col leading-none">
              <span className="font-display text-xl font-extrabold tracking-tight text-white">LADESA</span>
              <span className="mt-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-plum-300">Portal layanan</span>
            </span>
          </Link>
          <p className="relative mb-2 px-3 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-plum-300">Menu</p>
          <div className="relative">{navigation()}</div>
          <button
            type="button"
            className="relative mt-auto inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-3 text-left text-sm font-semibold text-plum-100 transition-colors hover:border-white/25 hover:bg-white/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            onClick={() => setConfirmOpen(true)}
          >
            <LogOut aria-hidden="true" className="size-4" />
            Keluar
          </button>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-plum-100/80 bg-paper/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
            <button
              ref={menuButtonRef}
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-full border border-plum-200 bg-white/80 text-plum-900 transition-colors hover:bg-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800 lg:hidden"
              aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setOpenMenuPath((current) => (current === location.pathname ? null : location.pathname))}
            >
              {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
            <div className="flex min-w-0 flex-1 items-center gap-3 lg:ml-2">
              <span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-plum-800 sm:inline-flex" aria-hidden="true">
                {initialsOf(profile?.nama_lengkap)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-plum-950">{profile?.nama_lengkap ?? 'LADESA'}</p>
                <p className="truncate text-xs text-slate-600">
                  {profile ? `${roleLabels[profile.role]} · ${wilayahAktif(profile)}` : 'Memuat profil'}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="hidden min-h-10 items-center gap-2 rounded-full border border-plum-200 bg-white/80 px-4 text-sm font-semibold text-plum-800 transition-colors hover:border-plum-300 hover:bg-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800 lg:inline-flex"
              onClick={() => setConfirmOpen(true)}
            >
              <LogOut aria-hidden="true" className="size-4" />
              Keluar
            </button>
          </header>

          {menuOpen && (
            <div
              className="animate-fade fixed inset-0 z-40 bg-plum-950/55 backdrop-blur-[2px] lg:hidden"
              aria-hidden="true"
              onClick={() => { closeMenu(); menuButtonRef.current?.focus() }}
            />
          )}
          <aside
            id="mobile-navigation"
            aria-label="Menu ponsel"
            aria-hidden={!menuOpen}
            {...(!menuOpen ? { inert: '' } : {})}
            className={cn(
              'fixed inset-y-0 left-0 z-50 flex w-[min(19rem,calc(100vw-2rem))] flex-col overflow-hidden bg-plum-900 p-4 text-plum-100 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] lg:hidden',
              menuOpen ? 'translate-x-0' : '-translate-x-full',
            )}
          >
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-amber-400" />
            <div className="relative mb-7 flex items-center justify-between">
              <Link
                to={profile ? NAV_BY_ROLE[profile.role][0].to : '/'}
                className="flex min-h-11 items-center gap-3 rounded-xl font-bold text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                onClick={closeMenu}
              >
                <BrandMark className="bg-white/10" />
                <span className="font-display text-xl font-extrabold">LADESA</span>
              </Link>
              <button
                type="button"
                className="grid size-11 place-items-center rounded-full border border-white/15 text-plum-100 hover:bg-white/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                aria-label="Tutup menu"
                onClick={() => { closeMenu(); menuButtonRef.current?.focus() }}
              >
                <X aria-hidden="true" />
              </button>
            </div>
            <div className="relative">{navigation(true)}</div>
            <button
              type="button"
              className="relative mt-auto inline-flex min-h-11 w-full items-center gap-2 rounded-xl border border-white/15 px-3 text-left text-sm font-semibold text-plum-100 hover:bg-white/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              onClick={() => { closeMenu(); setConfirmOpen(true) }}
            >
              <LogOut aria-hidden="true" className="size-4" />
              Keluar
            </button>
          </aside>

          <main id="konten" tabIndex={-1} className="mx-auto w-full max-w-screen-2xl px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">
            <div key={location.pathname} className="page-enter">{children}</div>
          </main>

          {nav.length > 0 && (
            <nav
              aria-label="Navigasi cepat"
              style={{ gridTemplateColumns: `repeat(${Math.min(nav.length, 5)}, minmax(0, 1fr))` }}
              className="fixed bottom-3 left-1/2 z-30 grid w-[min(30rem,calc(100vw-1.5rem))] -translate-x-1/2 gap-1 rounded-2xl border border-plum-100 bg-white/90 p-1.5 shadow-[var(--shadow-float)] backdrop-blur-xl lg:hidden"
            >
              {nav.slice(0, 5).map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-[0.63rem] font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-2px] focus-visible:outline-teal-800',
                      isActive ? 'bg-amber-100 text-plum-900' : 'text-slate-600 hover:bg-plum-50',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {Icon && <Icon aria-hidden="true" className="size-5" />}
                      <span aria-current={isActive ? 'page' : undefined} className="max-w-full truncate">{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          )}
        </div>
      </div>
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
