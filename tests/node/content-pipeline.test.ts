// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { bundleForMode, loadContent } from '../../scripts/lib/content.ts'

const root = process.cwd()
const content = loadContent(root)

describe('content pipeline', () => {
  it('loads every content file without schema problems', () => {
    expect(content.problems).toEqual([])
    expect(content.entries.length).toBeGreaterThan(0)
  })

  it('ships only published entries in production bundles', () => {
    const published = bundleForMode(content, 'published')
    expect(published.entries.every((e) => e.status === 'published')).toBe(true)
    expect(published.glossary.every((t) => t.status === 'published')).toBe(true)
    expect(JSON.stringify(published)).not.toContain('reviewNotes')
  })

  it('keeps drafts out of production even when they are linked from published entries', () => {
    const [first, second] = content.entries
    if (!first || !second) throw new Error('need two entries')
    const modified = {
      ...content,
      entries: [
        { ...first, status: 'published' as const, related: [second.id] },
        { ...second, status: 'draft' as const },
      ],
    }
    const bundle = bundleForMode(modified, 'published')
    expect(bundle.entries.map((e) => e.id)).toEqual([first.id])
    expect(bundle.entries[0]?.related).toEqual([])
  })

  it('includes drafts and review notes in preview bundles', () => {
    const preview = bundleForMode(content, 'preview')
    expect(preview.entries.length).toBe(content.entries.filter((e) => e.status !== 'archived').length)
  })
})

describe('validate-content script', () => {
  it('passes on the repository content', () => {
    const output = execFileSync(process.execPath, ['scripts/validate-content.ts'], { cwd: root, encoding: 'utf8' })
    expect(output).toMatch(/0 error\(s\)/)
  })

  it('checks generated animations match their recipes', () => {
    const output = execFileSync(process.execPath, ['scripts/generate-animations.ts', '--check'], { cwd: root, encoding: 'utf8' })
    expect(output).not.toMatch(/out of date/i)
  })
})
