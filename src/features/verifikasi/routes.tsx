import type { RouteObject } from 'react-router-dom'
import { withPublic } from '@/app/guards'
import { VerifikasiPage } from './pages/VerifikasiPage'

export const routes: RouteObject[] = [
  { path: '/verifikasi', element: withPublic(<VerifikasiPage />) },
  { path: '/verifikasi/:kode', element: withPublic(<VerifikasiPage />) },
]
