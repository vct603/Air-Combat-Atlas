import { createBrowserRouter, type RouteObject } from 'react-router'
import { PageLoading } from '../components/ui.tsx'
import HomePage from '../pages/HomePage.tsx'
import NotFoundPage from '../pages/NotFoundPage.tsx'
import { RootLayout, RouteError } from './RootLayout.tsx'

const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({ Component: (await load()).default })

/** Routes (spec §4). Pages other than the catalogue load on demand. */
export const routes: RouteObject[] = [
  {
    path: '/',
    Component: RootLayout,
    ErrorBoundary: RouteError,
    HydrateFallback: PageLoading,
    children: [
      { index: true, Component: HomePage },
      { path: 'maneuver/:slug', lazy: page(() => import('../pages/ManeuverPage.tsx')) },
      { path: 'glossary', lazy: page(() => import('../pages/GlossaryPage.tsx')) },
      { path: 'about', lazy: page(() => import('../pages/AboutPage.tsx')) },
      { path: 'changelog', lazy: page(() => import('../pages/ChangelogPage.tsx')) },
      { path: 'contributors', lazy: page(() => import('../pages/ContributorsPage.tsx')) },
      { path: 'studio', lazy: page(() => import('../pages/StudioPage.tsx')) },
      { path: '*', Component: NotFoundPage },
    ],
  },
  // Hidden route used only by the thumbnail generator during development (no site chrome).
  ...(import.meta.env.DEV ? [{ path: '/__thumbnail/:slug', HydrateFallback: () => null, lazy: page(() => import('../pages/ThumbnailPage.tsx')) }] : []),
]

export function createRouter() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'
  return createBrowserRouter(routes, { basename })
}
