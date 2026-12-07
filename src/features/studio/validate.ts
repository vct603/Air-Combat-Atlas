import { z } from 'zod'
import { CONTENT } from '../../lib/content.ts'
import type { Locale } from '../../schema/common.ts'
import { entrySchema, type Entry } from '../../schema/entry.ts'
import { checkCollection, checkEntry, formatIssue } from '../../schema/rules.ts'
import { cleanEntry } from './template.ts'

export interface StudioIssue {
  level: 'error' | 'warning'
  path: string
  message: string
}

/** Chinese wording for the schema's own custom messages (Zod's locale covers the rest). */
const CUSTOM_MESSAGES_ZH: Record<string, string> = {
  'must be lower-case kebab-case': '只能使用小寫英文、數字與連字號（例如 split-s）',
  'must be an ISO date (YYYY-MM-DD)': '日期格式須為 YYYY-MM-DD',
  'must be a path under thumbnails/, illustrations/, models/ or animations/': '素材路徑須位於 thumbnails/、illustrations/、models/ 或 animations/ 之下',
  'either url or publication is required': '網址與出版資訊至少需填寫一項',
  'end must be >= start': '結束時間不可早於開始時間',
}

const zodLocales = { 'zh-TW': z.locales.zhTW(), en: z.locales.en() }

/** Schema + content rules for a draft, using the same code as the CI validator. */
export function validateDraft(draft: Entry, lang: Locale, baseId?: string): { issues: StudioIssue[]; entry?: Entry } {
  const cleaned = cleanEntry(draft)
  const parsed = entrySchema.safeParse(cleaned, { error: zodLocales[lang].localeError })
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((issue) => ({
        level: 'error',
        path: issue.path.join('.'),
        message: (lang === 'zh-TW' && CUSTOM_MESSAGES_ZH[issue.message]) || issue.message,
      })),
    }
  }
  const entry = parsed.data
  const others = CONTENT.entries.filter((e) => e.id !== (baseId ?? '\u0000'))
  const ctx = { ...CONTENT, entries: [...others, entry] }
  const target = `entry:${entry.id}`
  const issues = [...checkCollection(ctx).filter((i) => i.target === target), ...checkEntry(entry, ctx)]
    // Thumbnails are rendered by maintainers after submission, so a missing file is expected.
    .filter((i) => i.code !== 'missing-asset')
  return {
    entry,
    issues: issues.map((issue) => ({ level: issue.level, path: issue.path ?? '', message: formatIssue(issue, lang) })),
  }
}
