import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { createRouter } from './app/router.tsx'
import { initI18n } from './i18n/index.ts'
import './index.css'
import { usePreferences } from './stores/preferences.ts'

initI18n(usePreferences.getState().language)
const router = createRouter()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
