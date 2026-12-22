import {
  Archive, ClipboardList, FileText, Home, MessageSquareWarning, PackageOpen,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { UserRole } from '@/types/domain'

export interface NavigationItem {
  to: string
  label: string
  icon?: LucideIcon
  end?: boolean
}

export const NAV_BY_ROLE: Record<UserRole, NavigationItem[]> = {
  warga: [
    { to: '/app', label: 'Dasbor', icon: Home, end: true },
    { to: '/app/surat', label: 'Surat', icon: FileText },
    { to: '/app/pengaduan', label: 'Pengaduan', icon: MessageSquareWarning },
    { to: '/app/bansos', label: 'Bansos', icon: PackageOpen },
    { to: '/app/aset', label: 'Aset', icon: Archive },
  ],
  admin_rt: [
    { to: '/admin', label: 'Dasbor', icon: Home, end: true },
    { to: '/admin/antrean', label: 'Antrean', icon: ClipboardList },
  ],
  admin_rw: [
    { to: '/admin', label: 'Dasbor', icon: Home, end: true },
    { to: '/admin/antrean', label: 'Antrean', icon: ClipboardList },
  ],
  admin_pusat: [
    { to: '/pusat', label: 'Dasbor', icon: Home, end: true },
    { to: '/pusat/antrean', label: 'Antrean', icon: ClipboardList },
    { to: '/pusat/surat', label: 'Surat', icon: FileText },
    { to: '/pusat/pengaduan', label: 'Pengaduan', icon: MessageSquareWarning },
    { to: '/pusat/bansos', label: 'Bansos', icon: PackageOpen },
    { to: '/pusat/aset', label: 'Aset', icon: Archive },
  ],
}
