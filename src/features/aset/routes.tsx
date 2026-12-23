import type { RouteObject } from 'react-router-dom'
import { withShell } from '@/app/guards'
import { AsetAdminDetailPage, AsetPusatPage } from './AdminPages'
import { AsetDetailPage, AsetKatalogPage, AsetNewPage } from './WargaPages'

export const routes: RouteObject[] = [
  { path: '/app/aset', element: withShell(['warga'], <AsetKatalogPage />) },
  { path: '/app/aset/baru', element: withShell(['warga'], <AsetNewPage />) },
  { path: '/app/aset/:id/revisi', element: withShell(['warga'], <AsetDetailPage />) },
  { path: '/app/aset/:id', element: withShell(['warga'], <AsetDetailPage />) },
  { path: '/admin/aset/:id', element: withShell(['admin_rt', 'admin_rw', 'admin_pusat'], <AsetAdminDetailPage />) },
  { path: '/pusat/aset', element: withShell(['admin_pusat'], <AsetPusatPage />) },
]
