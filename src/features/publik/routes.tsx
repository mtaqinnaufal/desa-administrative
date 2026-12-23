import type { RouteObject } from 'react-router-dom'
import { withPublic } from '@/app/guards'
import { AsetPublikPage, BansosPublikPage, BerandaPublik, LacakPublikPage, LayananPublikPage } from './Pages'

export const routes: RouteObject[] = [
  { path: '/', element: withPublic(<BerandaPublik />) },
  { path: '/layanan', element: withPublic(<LayananPublikPage />) },
  { path: '/bansos', element: withPublic(<BansosPublikPage />) },
  { path: '/aset', element: withPublic(<AsetPublikPage />) },
  { path: '/lacak', element: withPublic(<LacakPublikPage />) },
  { path: '/lacak/:kode', element: withPublic(<LacakPublikPage />) },
]
