import { checkTextSafety } from '../lib/text-safety.ts'
import type { AnimationMeta } from './animation.ts'
import type { LocalizedText } from './common.ts'
import type { Entry } from './entry.ts'
import type { GlossaryTerm } from './glossary.ts'
import type { AircraftModel } from './model.ts'
import type { Taxonomy } from './taxonomy.ts'

/**
 * Content rules that go beyond the JSON schema: cross references, publish requirements and
 * text safety. Shared by the CI validator and Atlas Studio. Automated checks only look at
 * the recorded fields — they never replace a reviewer's judgement on sources or licences.
 */

export type IssueLevel = 'error' | 'warning'

export interface Issue {
  level: IssueLevel
  code: IssueCode
  /** e.g. `entry:loop`, `glossary:stall`, `collection`. */
  target: string
  /** Field path inside the target, e.g. `references[0].url`. */
  path?: string
  params?: Record<string, string | number>
}

export interface RuleContext {
  entries: readonly Entry[]
  glossary: readonly GlossaryTerm[]
  models: readonly AircraftModel[]
  taxonomy: Taxonomy
  animations: readonly AnimationMeta[]
  /** Optional asset lookup (paths relative to public/). Skipped when not provided. */
  assetExists?: (assetPath: string) => boolean
}

const MESSAGES = {
  'unknown-era': ['未知的年代：{value}', 'Unknown era: {value}'],
  'unknown-category': ['未知的分類：{value}', 'Unknown category: {value}'],
  'unknown-related': ['相關條目不存在：{value}', 'Related entry does not exist: {value}'],
  'related-self': ['相關條目不可指向自己', 'An entry cannot be related to itself'],
  'related-unpublished': [
    '相關條目 {value} 尚未發布，正式網站不會顯示此連結',
    'Related entry {value} is not published; the link is hidden on the public site',
  ],
  'unknown-term': ['名詞不存在：{value}', 'Glossary term does not exist: {value}'],
  'unknown-model': ['展示模型不存在：{value}', 'Display model does not exist: {value}'],
  'missing-model': ['3D 條目至少需要一個展示模型', 'Animated entries need at least one display model'],
  'unknown-animation': ['動畫資源不存在：{value}', 'Animation resource does not exist: {value}'],
  'unknown-track': ['解說指向不存在的軌跡：{value}', 'Annotation refers to an unknown track: {value}'],
  'time-out-of-range': [
    '時間 {value} 秒超出動畫長度 {max} 秒',
    'Time {value}s is beyond the animation length of {max}s',
  ],
  'static-annotations': [
    '靜態圖解條目不使用 3D 解說',
    'Static entries do not use 3D annotations',
  ],
  'missing-asset': ['找不到素材檔案：{value}', 'Asset file not found: {value}'],
  'unrecognized-license': [
    '授權「{value}」不在自動識別清單中，需由審核者人工判斷',
    'Licence "{value}" is not recognised; a reviewer must decide manually',
  ],
  'unsafe-text': ['文字含有不允許的內容（{value}）：{detail}', 'Text contains disallowed content ({value}): {detail}'],
  'duplicate-id': ['重複的 ID：{value}', 'Duplicate id: {value}'],
  'duplicate-slug': ['重複的網址代稱：{value}', 'Duplicate slug: {value}'],
  'duplicate-name': [
    '名稱與 {value} 重複，請合併而非重複建立條目',
    'Name duplicates {value}; merge instead of creating a duplicate entry',
  ],
  'alias-collision': [
    '別名「{alias}」同時出現在 {value}，請確認是否為重複條目',
    'Alias "{alias}" also appears in {value}; check for a duplicate entry',
  ],
  'duplicate-reference-id': ['重複的來源 ID：{value}', 'Duplicate reference id: {value}'],
  'missing-translation': ['缺少{lang}內容', 'Missing {lang} text'],
  'missing-references': ['尚未提供任何來源', 'No references provided'],
  'missing-license': ['缺少「{value}」的授權紀錄', 'Missing a licence record for "{value}"'],
  'missing-contributors': ['尚未列出貢獻者', 'No contributors listed'],
  'review-notes-on-published': [
    '已發布條目仍有審核備註，請確認是否已處理',
    'Published entry still has review notes; confirm they are resolved',
  ],
} as const satisfies Record<string, readonly [string, string]>

export type IssueCode = keyof typeof MESSAGES

const LANG_NAMES = { 'zh-TW': ['中文', 'Chinese'], en: ['英文', 'English'] } as const

export function formatIssue(issue: Issue, lang: 'zh-TW' | 'en' = 'zh-TW'): string {
  const template = MESSAGES[issue.code][lang === 'zh-TW' ? 0 : 1]
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = issue.params?.[key]
    if (key === 'lang' && (value === 'zh-TW' || value === 'en')) {
      return LANG_NAMES[value][lang === 'zh-TW' ? 0 : 1]
    }
    return value === undefined ? '' : String(value)
  })
}

/** Statuses that must satisfy the publishing requirements (errors instead of warnings). */
const STRICT_STATUSES = new Set(['review', 'published'])

function localizedFields<T extends object>(
  record: T,
  keys: readonly (keyof T & string)[],
): [string, LocalizedText][] {
  return keys.map((key) => [key, record[key] as LocalizedText])
}

function checkSafety(target: string, fields: [string, LocalizedText][], issues: Issue[]) {
  for (const [field, text] of fields) {
    for (const lang of ['zh-TW', 'en'] as const) {
      for (const problem of checkTextSafety(text[lang])) {
        issues.push({
          level: 'error',
          code: 'unsafe-text',
          target,
          path: `${field}.${lang}`,
          params: { value: problem.code, detail: problem.detail },
        })
      }
    }
  }
}

function requireTranslations(
  target: string,
  fields: [string, LocalizedText][],
  level: IssueLevel,
  issues: Issue[],
) {
  for (const [field, text] of fields) {
    for (const lang of ['zh-TW', 'en'] as const) {
      if (!text[lang].trim()) {
        issues.push({ level, code: 'missing-translation', target, path: `${field}.${lang}`, params: { lang } })
      }
    }
  }
}

export function checkEntry(entry: Entry, ctx: RuleContext): Issue[] {
  const issues: Issue[] = []
  const target = `entry:${entry.id}`
  const strict = STRICT_STATUSES.has(entry.status)
  const requirementLevel: IssueLevel = strict ? 'error' : 'warning'

  const eras = new Set(ctx.taxonomy.eras.map((e) => e.id))
  const categories = new Set(ctx.taxonomy.categories.map((c) => c.id))
  entry.eras.forEach((era, i) => {
    if (!eras.has(era)) issues.push({ level: 'error', code: 'unknown-era', target, path: `eras[${i}]`, params: { value: era } })
  })
  entry.categories.forEach((cat, i) => {
    if (!categories.has(cat)) issues.push({ level: 'error', code: 'unknown-category', target, path: `categories[${i}]`, params: { value: cat } })
  })

  const entriesById = new Map(ctx.entries.map((e) => [e.id, e]))
  entry.related.forEach((id, i) => {
    const path = `related[${i}]`
    if (id === entry.id) issues.push({ level: 'error', code: 'related-self', target, path })
    else if (!entriesById.has(id)) issues.push({ level: 'error', code: 'unknown-related', target, path, params: { value: id } })
    else if (entry.status === 'published' && entriesById.get(id)?.status !== 'published') {
      issues.push({ level: 'warning', code: 'related-unpublished', target, path, params: { value: id } })
    }
  })

  const terms = new Set(ctx.glossary.map((t) => t.id))
  entry.glossaryTerms.forEach((id, i) => {
    if (!terms.has(id)) issues.push({ level: 'error', code: 'unknown-term', target, path: `glossaryTerms[${i}]`, params: { value: id } })
  })

  const models = new Set(ctx.models.map((m) => m.id))
  entry.aircraft.forEach((id, i) => {
    if (!models.has(id)) issues.push({ level: 'error', code: 'unknown-model', target, path: `aircraft[${i}]`, params: { value: id } })
  })

  if (entry.animation) {
    if (entry.aircraft.length === 0) {
      issues.push({ level: requirementLevel, code: 'missing-model', target, path: 'aircraft' })
    }
    const meta = ctx.animations.find((a) => a.id === entry.animation?.id)
    if (!meta) {
      issues.push({ level: 'error', code: 'unknown-animation', target, path: 'animation.id', params: { value: entry.animation.id } })
    } else {
      const tracks = new Set(meta.tracks.map((t) => t.id))
      const max = meta.duration
      const checkTime = (value: number, path: string) => {
        if (value > max + 1e-6) issues.push({ level: 'error', code: 'time-out-of-range', target, path, params: { value, max } })
      }
      if (entry.animation.thumbnailTime !== undefined) checkTime(entry.animation.thumbnailTime, 'animation.thumbnailTime')
      entry.annotations.forEach((a, i) => {
        checkTime(a.start, `annotations[${i}].start`)
        checkTime(a.end, `annotations[${i}].end`)
        if (a.anchor.type !== 'world' && !tracks.has(a.anchor.track)) {
          issues.push({ level: 'error', code: 'unknown-track', target, path: `annotations[${i}].anchor.track`, params: { value: a.anchor.track } })
        }
        if (a.anchor.type === 'path') checkTime(a.anchor.time, `annotations[${i}].anchor.time`)
      })
    }
  } else if (entry.annotations.length > 0) {
    issues.push({ level: 'warning', code: 'static-annotations', target, path: 'annotations' })
  }

  if (ctx.assetExists && !ctx.assetExists(entry.thumbnail.src)) {
    issues.push({ level: requirementLevel, code: 'missing-asset', target, path: 'thumbnail.src', params: { value: entry.thumbnail.src } })
  }

  const knownLicenses = new Set(ctx.taxonomy.licenses.map((l) => l.id))
  entry.licenses.forEach((record, i) => {
    if (!knownLicenses.has(record.license)) {
      issues.push({ level: 'warning', code: 'unrecognized-license', target, path: `licenses[${i}].license`, params: { value: record.license } })
    }
  })

  const refIds = new Set<string>()
  entry.references.forEach((ref, i) => {
    if (refIds.has(ref.id)) issues.push({ level: 'error', code: 'duplicate-reference-id', target, path: `references[${i}].id`, params: { value: ref.id } })
    refIds.add(ref.id)
  })

  const textFields = localizedFields(entry, ['name', 'description', 'history', 'principles'])
  checkSafety(target, [...textFields, ['thumbnail.alt', entry.thumbnail.alt], ...entry.annotations.map((a, i): [string, LocalizedText] => [`annotations[${i}].text`, a.text])], issues)

  // Publishing requirements: errors for review/published, reminders for drafts.
  requireTranslations(target, [...localizedFields(entry, ['name', 'description']), ['thumbnail.alt', entry.thumbnail.alt]], requirementLevel, issues)
  if (entry.references.length === 0) issues.push({ level: requirementLevel, code: 'missing-references', target, path: 'references' })
  if (entry.contributors.length === 0) issues.push({ level: requirementLevel, code: 'missing-contributors', target, path: 'contributors' })
  const licensedAssets = new Set(entry.licenses.map((l) => l.asset))
  const requiredAssets = ['text', 'thumbnail', ...(entry.animation ? ['animation'] : [])]
  for (const asset of requiredAssets) {
    if (!licensedAssets.has(asset)) issues.push({ level: requirementLevel, code: 'missing-license', target, path: 'licenses', params: { value: asset } })
  }
  if (entry.status === 'published' && entry.reviewNotes?.trim()) {
    issues.push({ level: 'warning', code: 'review-notes-on-published', target, path: 'reviewNotes' })
  }

  return issues
}

export function checkGlossaryTerm(term: GlossaryTerm, ctx: RuleContext): Issue[] {
  const issues: Issue[] = []
  const target = `glossary:${term.id}`
  const requirementLevel: IssueLevel = STRICT_STATUSES.has(term.status) ? 'error' : 'warning'
  const entries = new Set(ctx.entries.map((e) => e.id))
  const terms = new Set(ctx.glossary.map((t) => t.id))
  term.relatedEntries.forEach((id, i) => {
    if (!entries.has(id)) issues.push({ level: 'error', code: 'unknown-related', target, path: `relatedEntries[${i}]`, params: { value: id } })
  })
  term.relatedTerms.forEach((id, i) => {
    if (id === term.id) issues.push({ level: 'error', code: 'related-self', target, path: `relatedTerms[${i}]` })
    else if (!terms.has(id)) issues.push({ level: 'error', code: 'unknown-term', target, path: `relatedTerms[${i}]`, params: { value: id } })
  })
  const fields = localizedFields(term, ['term', 'definition'])
  checkSafety(target, fields, issues)
  requireTranslations(target, fields, requirementLevel, issues)
  if (term.references.length === 0) issues.push({ level: requirementLevel, code: 'missing-references', target, path: 'references' })
  if (term.contributors.length === 0) issues.push({ level: requirementLevel, code: 'missing-contributors', target, path: 'contributors' })
  return issues
}

function normalizeName(value: string): string {
  return value.toLowerCase().replace(/[\s\-_'’"“”().（）·・]/g, '')
}

/** Uniqueness and duplicate detection across the whole collection. */
export function checkCollection(ctx: RuleContext): Issue[] {
  const issues: Issue[] = []
  const seenIds = new Map<string, string>()
  const seenSlugs = new Map<string, string>()
  const seenNames = new Map<string, string>()
  const aliasOwners = new Map<string, string>()

  for (const entry of ctx.entries) {
    const target = `entry:${entry.id}`
    if (seenIds.has(entry.id)) issues.push({ level: 'error', code: 'duplicate-id', target, params: { value: entry.id } })
    seenIds.set(entry.id, entry.id)
    if (seenSlugs.has(entry.slug)) issues.push({ level: 'error', code: 'duplicate-slug', target, params: { value: entry.slug } })
    seenSlugs.set(entry.slug, entry.id)

    for (const lang of ['zh-TW', 'en'] as const) {
      const key = normalizeName(entry.name[lang])
      if (!key) continue
      const owner = seenNames.get(`${lang}:${key}`)
      if (owner && owner !== entry.id) issues.push({ level: 'error', code: 'duplicate-name', target, path: `name.${lang}`, params: { value: owner } })
      seenNames.set(`${lang}:${key}`, entry.id)
    }
  }

  for (const entry of ctx.entries) {
    const names = [entry.name['zh-TW'], entry.name.en, ...entry.aliases].map(normalizeName).filter(Boolean)
    for (const name of new Set(names)) {
      const owner = aliasOwners.get(name)
      if (owner && owner !== entry.id) {
        issues.push({ level: 'warning', code: 'alias-collision', target: `entry:${entry.id}`, path: 'aliases', params: { alias: name, value: owner } })
      } else {
        aliasOwners.set(name, entry.id)
      }
    }
  }

  const termIds = new Set<string>()
  for (const term of ctx.glossary) {
    if (termIds.has(term.id)) issues.push({ level: 'error', code: 'duplicate-id', target: `glossary:${term.id}`, params: { value: term.id } })
    termIds.add(term.id)
  }
  return issues
}

export function checkAll(ctx: RuleContext): Issue[] {
  return [
    ...checkCollection(ctx),
    ...ctx.entries.flatMap((entry) => checkEntry(entry, ctx)),
    ...ctx.glossary.flatMap((term) => checkGlossaryTerm(term, ctx)),
  ]
}
