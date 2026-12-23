import type { RouteObject } from 'react-router-dom'
import { withShell } from '@/app/guards'
import { AdminPengaduanDetailRoute, AdminPengaduanListPage } from './AdminPages'
import { PengaduanDetailPage, PengaduanListPage, PengaduanNewPage } from './WargaPages'

export const routes: RouteObject[] = [
  { path: '/app/pengaduan', element: withShell(['warga'], <PengaduanListPage />) },
  { path: '/app/pengaduan/baru', element: withShell(['warga'], <PengaduanNewPage />) },
  { path: '/app/pengaduan/:id/revisi', element: withShell(['warga'], <PengaduanDetailPage forceRevisi />) },
  { path: '/app/pengaduan/:id', element: withShell(['warga'], <PengaduanDetailPage />) },
  { path: '/admin/pengaduan/:id', element: withShell(['admin_rt', 'admin_rw', 'admin_pusat'], <AdminPengaduanDetailRoute />) },
  { path: '/pusat/pengaduan', element: withShell(['admin_pusat'], <AdminPengaduanListPage />) },
]
