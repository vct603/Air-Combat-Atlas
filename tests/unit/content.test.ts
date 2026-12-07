import { describe, expect, it } from 'vitest'
import { checkAll, checkEntry, entrySchema, formatIssue, type Entry } from '../../src/schema/index.ts'
import { context, entries, entry, files, glossary } from './fixtures.ts'

describe('repository content', () => {
  it('parses with the current schema', () => {
    expect(entries.length).toBe(Object.keys(files.entryFiles).length)
    expect(glossary.length).toBe(Object.keys(files.glossaryFiles).length)
  })

  it('uses file names that match ids', () => {
    for (const [file, raw] of Object.entries(files.entryFiles)) {
      expect(file.endsWith(`/${(raw as { id: string }).id}.json`)).toBe(true)
    }
  })

  it('has no rule errors (drafts may still have reminders)', () => {
    const errors = checkAll(context()).filter((issue) => issue.level === 'error')
    expect(errors.map((e) => `${e.target} ${e.path ?? ''} ${formatIssue(e, 'en')}`)).toEqual([])
  })

  it('never marks AI-assisted drafts as reviewed', () => {
    for (const e of entries.filter((x) => x.aiAssisted)) {
      expect(e.status === 'published' ? e.references.length : 1).toBeGreaterThan(0)
    }
  })
})

describe('entry schema', () => {
  it('rejects unknown fields and invalid slugs', () => {
    const base = entry('loop')
    expect(entrySchema.safeParse({ ...base, extra: true }).success).toBe(false)
    expect(entrySchema.safeParse({ ...base, slug: 'Loop Maneuver' }).success).toBe(false)
  })

  it('rejects annotations that end before they start', () => {
    const base = entry('loop')
    const bad = { ...base, annotations: [{ ...base.annotations[0], start: 5, end: 1 }] }
    expect(entrySchema.safeParse(bad).success).toBe(false)
  })
})

describe('content rules', () => {
  const codesFor = (e: Entry, others: Entry[] = entries) =>
    checkEntry(e, context({ entries: others.map((x) => (x.id === e.id ? e : x)) }))

  it('reports unknown taxonomy, related entries and models', () => {
    const e = entry('loop')
    e.eras = ['jurassic']
    e.related = ['loop', 'does-not-exist']
    e.aircraft = ['ghost']
    const codes = codesFor(e).map((i) => i.code)
    expect(codes).toEqual(expect.arrayContaining(['unknown-era', 'related-self', 'unknown-related', 'unknown-model']))
  })

  it('reports annotation times beyond the animation', () => {
    const e = entry('loop')
    e.annotations = [{ ...e.annotations[0]!, start: 0, end: 999 }]
    expect(codesFor(e).some((i) => i.code === 'time-out-of-range')).toBe(true)
  })

  it('treats missing sources as reminders for drafts but errors for review', () => {
    const draft = entry('loop')
    draft.references = []
    draft.status = 'draft'
    expect(codesFor(draft).find((i) => i.code === 'missing-references')?.level).toBe('warning')
    const review = { ...draft, status: 'review' as const }
    expect(codesFor(review).find((i) => i.code === 'missing-references')?.level).toBe('error')
  })

  it('flags unsafe text in any language', () => {
    const e = entry('loop')
    e.description = { ...e.description, en: 'See [this](javascript:alert(1))' }
    expect(codesFor(e).some((i) => i.code === 'unsafe-text' && i.path === 'description.en')).toBe(true)
  })

  it('detects duplicate names and aliases across entries', () => {
    const copy = entry('loop')
    copy.id = 'loop-copy'
    copy.slug = 'loop-copy'
    const issues = checkAll(context({ entries: [...entries, copy] }))
    expect(issues.some((i) => i.code === 'duplicate-name' || i.code === 'alias-collision')).toBe(true)
  })

  it('formats issues in both languages', () => {
    const issue = { level: 'error' as const, code: 'unknown-era' as const, target: 'entry:x', params: { value: 'jurassic' } }
    expect(formatIssue(issue, 'zh-TW')).toContain('jurassic')
    expect(formatIssue(issue, 'en')).toBe('Unknown era: jurassic')
  })
})
