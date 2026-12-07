import type { Locale, LocalizedText } from '../schema/common.ts'

export interface LocalizedValue {
  text: string
  /** Language of the returned text (differs from the requested one when falling back). */
  lang: Locale
  isFallback: boolean
}

/** Returns text in the requested language, falling back to the other one when empty. */
export function localize(value: LocalizedText, lang: Locale): LocalizedValue {
  const primary = value[lang]?.trim()
  if (primary) return { text: value[lang], lang, isFallback: false }
  const other: Locale = lang === 'zh-TW' ? 'en' : 'zh-TW'
  const secondary = value[other]?.trim()
  return secondary ? { text: value[other], lang: other, isFallback: true } : { text: '', lang, isFallback: false }
}

export function pick(value: LocalizedText, lang: Locale): string {
  return localize(value, lang).text
}

/** BCP 47 tag for the html `lang` attribute. */
export function htmlLang(lang: Locale): string {
  return lang === 'zh-TW' ? 'zh-Hant-TW' : 'en'
}

export function otherLocale(lang: Locale): Locale {
  return lang === 'zh-TW' ? 'en' : 'zh-TW'
}
