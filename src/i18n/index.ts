import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from '../locales/en/common.json'
import zhTW from '../locales/zh-TW/common.json'
import type { Locale } from '../schema/common.ts'

export const LANGUAGES: { code: Locale; label: string }[] = [
  { code: 'zh-TW', label: '繁體中文' },
  { code: 'en', label: 'English' },
]

export function detectLanguage(): Locale {
  const candidates = typeof navigator === 'undefined' ? [] : navigator.languages ?? [navigator.language]
  for (const lang of candidates) {
    if (/^zh/i.test(lang)) return 'zh-TW'
    if (/^en/i.test(lang)) return 'en'
  }
  return 'zh-TW'
}

export function initI18n(lang: Locale) {
  if (i18n.isInitialized) {
    void i18n.changeLanguage(lang)
    return i18n
  }
  void i18n.use(initReactI18next).init({
    resources: { 'zh-TW': { translation: zhTW }, en: { translation: en } },
    lng: lang,
    fallbackLng: ['zh-TW', 'en'],
    interpolation: { escapeValue: false },
    returnNull: false,
  })
  return i18n
}

export default i18n
