import { describe, expect, it } from 'vitest'
import { entryFromImport, newEntryTemplate, sanitizeDeep, serializeEntry } from '../../src/features/studio/template.ts'
import { validateDraft } from '../../src/features/studio/validate.ts'
import { entrySchema } from '../../src/schema/index.ts'
import { entry } from './fixtures.ts'

describe('Atlas Studio helpers', () => {
  it('starts new entries as drafts that fail validation until filled in', () => {
    const draft = newEntryTemplate()
    expect(draft.status).toBe('draft')
    const result = validateDraft(draft, 'en')
    expect(result.issues.some((i) => i.level === 'error')).toBe(true)
  })

  it('accepts an existing entry unchanged', () => {
    const loop = entry('loop')
    const result = validateDraft(loop, 'en', 'loop')
    expect(result.issues.filter((i) => i.level === 'error')).toEqual([])
    expect(result.entry).toBeDefined()
  })

  it('reports a duplicate id for a new entry', () => {
    const loop = entry('loop')
    const result = validateDraft(loop, 'en')
    expect(result.issues.some((i) => i.level === 'error')).toBe(true)
  })

  it('strips markup and control characters from imported JSON', () => {
    const loop = entry('loop')
    const dirty = { ...loop, description: { ...loop.description, en: 'Hello <script>x</script>‮' } }
    const cleaned = sanitizeDeep(structuredClone(dirty))
    expect(cleaned.description.en).toBe('Hello x')
    expect(() => entryFromImport({ not: 'an entry' })).toThrow()
  })

  it('serializes entries in schema order with a trailing newline', () => {
    const text = serializeEntry(entry('loop'))
    expect(text.endsWith('\n')).toBe(true)
    const keys = Object.keys(JSON.parse(text) as object)
    const schemaKeys = Object.keys(entrySchema.shape).filter((k) => keys.includes(k))
    expect(keys).toEqual(schemaKeys)
  })
})

describe('Atlas Studio messages', () => {
  it('reports schema problems in the interface language', () => {
    const draft = { ...newEntryTemplate(), id: 'Bad ID' }
    const zh = validateDraft(draft, 'zh-TW').issues.map((i) => i.message).join('\n')
    const en = validateDraft(draft, 'en').issues.map((i) => i.message).join('\n')
    expect(zh).toContain('小寫英文')
    expect(en).toContain('kebab-case')
  })
})
