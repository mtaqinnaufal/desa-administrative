import type { RouteObject } from 'react-router-dom'
import { withShell } from '@/app/guards'
import { AntreanPusatPage, AntreanWilayahPage, DasborWilayahPage } from './Pages'

export const routes: RouteObject[] = [
  { path: '/admin', element: withShell(['admin_rt', 'admin_rw'], <DasborWilayahPage />) },
  { path: '/admin/antrean', element: withShell(['admin_rt', 'admin_rw'], <AntreanWilayahPage />) },
  { path: '/pusat/antrean', element: withShell(['admin_pusat'], <AntreanPusatPage />) },
]
