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

describe('relative animation tracks', () => {
  it('hold the requested offset from the reference track and face along their path', async () => {
    const { buildAnimation } = await import('../../scripts/lib/kinematics.ts')
    const { Quaternion, Vector3 } = await import('three')
    const data = buildAnimation({
      id: 'relative-test',
      tracks: [
        { id: 'wing', relative: { to: 'lead', offsets: [[0, 10, 0, 20], [4, 10, 0, 20]] } },
        { id: 'lead', segments: [{ duration: 4, speed: 20 }] },
      ],
    })
    const [wing, lead] = data.tracks
    for (const i of [0, 60, 120]) {
      const w = wing!.keyframes[i]!
      const l = lead!.keyframes[i]!
      expect(w[1] - l[1]).toBeCloseTo(10, 1) // 10 units to the right (+X while heading -Z)
      expect(w[3] - l[3]).toBeCloseTo(20, 1) // 20 units behind (+Z)
      const forward = new Vector3(0, 0, -1).applyQuaternion(new Quaternion(w[4], w[5], w[6], w[7]))
      expect(forward.z).toBeCloseTo(-1, 2)
    }
  })
})
