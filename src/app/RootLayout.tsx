import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, ScrollRestoration, useNavigation } from 'react-router'
import { Footer, PreviewBanner } from '../components/Footer.tsx'
import { Header } from '../components/Header.tsx'
import { htmlLang } from '../lib/localize.ts'
import { useApplyPreferences, usePreferences } from '../stores/preferences.ts'

export function RootLayout() {
  const { t, i18n } = useTranslation()
  const language = usePreferences((s) => s.language)
  const navigation = useNavigation()
  useApplyPreferences()

  useEffect(() => {
    if (i18n.language !== language) void i18n.changeLanguage(language)
    document.documentElement.lang = htmlLang(language)
  }, [language, i18n])

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:shadow"
      >
        {t('nav.skip')}
      </a>
      {navigation.state === 'loading' ? (
        <div className="fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse bg-accent" role="progressbar" aria-label={t('common.loading')} />
      ) : null}
      <PreviewBanner />
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration getKey={(location) => location.pathname + location.search} />
    </>
  )
}

export function RouteError() {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <p className="text-lg font-semibold">{t('error.title')}</p>
      <p className="mt-2 text-muted">{t('error.body')}</p>
      <button type="button" className="btn mt-6" onClick={() => window.location.reload()}>
        {t('error.reload')}
      </button>
    </div>
  )
}
