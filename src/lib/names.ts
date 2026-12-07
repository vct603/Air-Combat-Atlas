import { SITE } from '../config/site.ts'
import type { LocalizedText } from '../schema/common.ts'
import { htmlLang, localize, otherLocale, type LocalizedValue } from './localize.ts'

export interface EntryName {
  /** Main name (SITE.primaryNameLocale, falling back to the other language when empty). */
  primary: LocalizedValue
  /** The name in the other language, when it exists and differs. */
  secondary: LocalizedValue | null
}

/** Names of an entry in display order, independent of the interface language. */
export function entryName(name: LocalizedText): EntryName {
  const primary = localize(name, SITE.primaryNameLocale)
  const other = otherLocale(primary.lang)
  const text = name[other]?.trim()
  const secondary = text && text !== primary.text.trim() ? { text: name[other], lang: other, isFallback: false } : null
  return { primary, secondary }
}

/** One-line label, e.g. for page titles: "Split-S 半滾倒轉". */
export function entryLabel(name: LocalizedText): string {
  const { primary, secondary } = entryName(name)
  return secondary ? `${primary.text} ${secondary.text}` : primary.text
}

/** Main name only, for lists, links and sorting. */
export function primaryName(name: LocalizedText): string {
  return entryName(name).primary.text
}

export const nameLang = (value: LocalizedValue) => htmlLang(value.lang)
