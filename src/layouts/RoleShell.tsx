import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { ConfirmDialog } from '@/components/ui'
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

export function RoleShell({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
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
        <NavLink key={to} to={to} end={end} onClick={() => mobile && setMenuOpen(false)} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 ${isActive ? 'bg-teal-50 text-teal-900' : 'text-slate-700 hover:bg-slate-100'}`}>
          {({ isActive }) => <>{Icon && <Icon aria-hidden="true" className="size-5 shrink-0" />}<span aria-current={isActive ? 'page' : undefined}>{label}</span></>}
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a className="skip-link" href="#konten">Lewati ke konten</a>
      <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-screen border-r border-slate-200 bg-white p-4 lg:flex lg:flex-col">
          <Link to={profile ? NAV_BY_ROLE[profile.role][0].to : '/'} className="mb-8 flex items-center gap-3 rounded-lg p-2 font-bold text-teal-950"><span className="grid size-10 place-items-center rounded-xl bg-teal-800 text-white">L</span><span>LADESA</span></Link>
          {navigation()}
          <button type="button" className="mt-auto min-h-11 rounded-xl px-3 text-left text-sm font-semibold text-slate-700 hover:bg-slate-100" onClick={() => setConfirmOpen(true)}>Keluar</button>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
            <button ref={menuButtonRef} type="button" className="inline-flex size-11 items-center justify-center rounded-xl text-slate-800 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 lg:hidden" aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen((open) => !open)}>
              {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
            <div className="min-w-0 flex-1 lg:ml-2">
              <p className="truncate text-sm font-bold text-slate-950">{profile?.nama_lengkap ?? 'LADESA'}</p>
              <p className="truncate text-xs text-slate-600">{profile ? `${roleLabels[profile.role]} · ${wilayahAktif(profile)}` : 'Memuat profil'}</p>
            </div>
            <button type="button" className="hidden min-h-11 rounded-xl px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 lg:block" onClick={() => setConfirmOpen(true)}>Keluar</button>
          </header>

          {menuOpen && <div className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" aria-hidden="true" onClick={() => { setMenuOpen(false); menuButtonRef.current?.focus() }} />}
          <aside id="mobile-navigation" aria-label="Menu ponsel" aria-hidden={!menuOpen} {...(!menuOpen ? { inert: '' } : {})} className={`fixed inset-y-0 left-0 z-40 w-[min(19rem,calc(100vw-2rem))] border-r border-slate-200 bg-white p-4 shadow-xl transition-transform lg:hidden ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
            <div className="mb-7 flex items-center justify-between">
              <Link to={profile ? NAV_BY_ROLE[profile.role][0].to : '/'} className="flex min-h-11 items-center gap-3 font-bold text-teal-950" onClick={() => setMenuOpen(false)}><span className="grid size-9 place-items-center rounded-xl bg-teal-800 text-white">L</span>LADESA</Link>
              <button type="button" className="grid size-11 place-items-center rounded-xl hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800" aria-label="Tutup menu" onClick={() => { setMenuOpen(false); menuButtonRef.current?.focus() }}><X aria-hidden="true" /></button>
            </div>
            {navigation(true)}
            <button type="button" className="mt-5 min-h-11 w-full rounded-xl px-3 text-left text-sm font-semibold text-slate-700 hover:bg-slate-100" onClick={() => { setMenuOpen(false); setConfirmOpen(true) }}>Keluar</button>
          </aside>

          <main id="konten" tabIndex={-1} className="mx-auto w-full max-w-screen-2xl px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-8">{children}</main>

          <nav aria-label="Navigasi cepat" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
            {nav.slice(0, 5).map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[0.68rem] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-800 ${isActive ? 'text-teal-900' : 'text-slate-600'}`}>
                {({ isActive }) => <>{Icon && <Icon aria-hidden="true" className="size-5" />}<span aria-current={isActive ? 'page' : undefined} className="max-w-full truncate">{label}</span></>}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
      <ConfirmDialog open={confirmOpen} onOpenChange={setConfirmOpen} title="Keluar dari LADESA?" description="Sesi Anda akan diakhiri dan Anda kembali ke halaman masuk." confirmLabel="Keluar" variant="danger" loading={loggingOut} onConfirm={logout} />
    </div>
  )
}
