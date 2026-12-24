import type { IconName } from '@/components/icons'
import type { UserRole } from '@/types/domain'

export interface NavigationItem {
  to: string
  label: string
  icon?: IconName
  end?: boolean
}

export const NAV_BY_ROLE: Record<UserRole, NavigationItem[]> = {
  warga: [
    { to: '/app', label: 'Dasbor', icon: 'home', end: true },
    { to: '/app/surat', label: 'Surat', icon: 'document' },
    { to: '/app/pengaduan', label: 'Pengaduan', icon: 'megaphone' },
    { to: '/app/bansos', label: 'Bansos', icon: 'heart-hands' },
    { to: '/app/aset', label: 'Aset', icon: 'archive' },
  ],
  admin_rt: [
    { to: '/admin', label: 'Dasbor', icon: 'home', end: true },
    { to: '/admin/antrean', label: 'Antrean', icon: 'clipboard-list' },
  ],
  admin_rw: [
    { to: '/admin', label: 'Dasbor', icon: 'home', end: true },
    { to: '/admin/antrean', label: 'Antrean', icon: 'clipboard-list' },
  ],
  admin_pusat: [
    { to: '/pusat', label: 'Dasbor', icon: 'home', end: true },
    { to: '/pusat/antrean', label: 'Antrean', icon: 'clipboard-list' },
    { to: '/pusat/surat', label: 'Surat', icon: 'document' },
    { to: '/pusat/pengaduan', label: 'Pengaduan', icon: 'megaphone' },
    { to: '/pusat/bansos', label: 'Bansos', icon: 'heart-hands' },
    { to: '/pusat/aset', label: 'Aset', icon: 'archive' },
  ],
}
