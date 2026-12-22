import { createBrowserRouter, type RouteObject } from 'react-router-dom'
import { NotFoundPage } from './NotFoundPage'

const featureModules = import.meta.glob<{ routes: RouteObject[] }>('/src/features/*/routes.tsx', { eager: true })
const featureRoutes = Object.values(featureModules).flatMap((feature) => feature.routes)

export const router = createBrowserRouter([
  ...featureRoutes,
  { path: '*', element: <NotFoundPage /> },
])
