import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { SITE } from '../config/site.ts'
import type { Locale } from '../schema/common.ts'
import { usePreferences } from '../stores/preferences.ts'

export function useLang(): Locale {
  return usePreferences((s) => s.language)
}

export function useDocumentTitle(title?: string) {
  const { t } = useTranslation()
  useEffect(() => {
    document.title = title ? `${title} · ${SITE.name}` : `${SITE.name} — ${t('site.tagline')}`
  }, [title, t])
}
