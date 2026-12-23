import type { RouteObject } from 'react-router-dom'
import { withShell } from '@/app/guards'
import { SuratAdminDetailPage } from './pages/SuratAdminDetailPage'
import { SuratBaruPage } from './pages/SuratBaruPage'
import { SuratCetakPage } from './pages/SuratCetakPage'
import { SuratDetailPage } from './pages/SuratDetailPage'
import { SuratPusatListPage } from './pages/SuratPusatListPage'
import { SuratWargaListPage } from './pages/SuratWargaListPage'

export const routes: RouteObject[] = [
  { path: '/app/surat', element: withShell(['warga'], <SuratWargaListPage />) },
  { path: '/app/surat/baru', element: withShell(['warga'], <SuratBaruPage />) },
  { path: '/app/surat/:id', element: withShell(['warga'], <SuratDetailPage />) },
  {
    path: '/app/surat/:id/cetak',
    element: withShell(['warga', 'admin_rt', 'admin_rw', 'admin_pusat'], <SuratCetakPage />),
  },
  {
    path: '/admin/surat/:id',
    element: withShell(['admin_rt', 'admin_rw', 'admin_pusat'], <SuratAdminDetailPage />),
  },
  { path: '/pusat/surat', element: withShell(['admin_pusat'], <SuratPusatListPage />) },
]
