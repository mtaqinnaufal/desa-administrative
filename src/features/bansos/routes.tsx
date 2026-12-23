import type { RouteObject } from 'react-router-dom'
import { withShell } from '@/app/guards'
import { BansosAdminDetailPage } from './pages/BansosAdminDetailPage'
import { BansosDaftarPage } from './pages/BansosDaftarPage'
import { BansosPusatListPage } from './pages/BansosPusatListPage'
import { BansosPusatProgramDetailPage } from './pages/BansosPusatProgramDetailPage'
import { BansosWargaDetailPage } from './pages/BansosWargaDetailPage'
import { BansosWargaListPage } from './pages/BansosWargaListPage'

export const routes: RouteObject[] = [
  { path: '/app/bansos', element: withShell(['warga'], <BansosWargaListPage />) },
  { path: '/app/bansos/:programId/daftar', element: withShell(['warga'], <BansosDaftarPage />) },
  {
    path: '/app/bansos/pengajuan/:id',
    element: withShell(['warga'], <BansosWargaDetailPage />),
  },
  {
    path: '/admin/bansos/:id',
    element: withShell(['admin_rt', 'admin_rw', 'admin_pusat'], <BansosAdminDetailPage />),
  },
  { path: '/pusat/bansos', element: withShell(['admin_pusat'], <BansosPusatListPage />) },
  {
    path: '/pusat/bansos/:programId',
    element: withShell(['admin_pusat'], <BansosPusatProgramDetailPage />),
  },
]
