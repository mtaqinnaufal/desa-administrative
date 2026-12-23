import type { RouteObject } from 'react-router-dom'
import { withShell } from '@/app/guards'
import { DasborPusatPage } from './pages/DasborPusatPage'

export const routes: RouteObject[] = [
  { path: '/pusat', element: withShell(['admin_pusat'], <DasborPusatPage />) },
]
