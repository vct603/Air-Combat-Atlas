import { describe, expect, it } from 'vitest'
import { correctionIssueUrl, editFileUrl, entryFilePath, newFileUrl } from '../../src/lib/github.ts'
import { SITE } from '../../src/config/site.ts'

describe('GitHub links', () => {
  it('point at the configured repository without credentials', () => {
    const url = new URL(newFileUrl(entryFilePath('loop'), '{"id":"loop"}'))
    expect(url.origin).toBe('https://github.com')
    expect(url.pathname).toBe(`/${SITE.repository}/new/${SITE.defaultBranch}`)
    expect(url.searchParams.get('filename')).toBe('src/data/entries/loop.json')
    expect(url.searchParams.get('value')).toBe('{"id":"loop"}')
    expect(url.username + url.password).toBe('')
  })

  it('builds edit and correction links', () => {
    expect(editFileUrl('src/data/entries/loop.json')).toMatch(/\/edit\/main\/src\/data\/entries\/loop\.json$/)
    const issue = new URL(correctionIssueUrl('loop', '筋斗'))
    expect(issue.searchParams.get('template')).toBe('content_correction.yml')
    expect(issue.searchParams.get('entry')).toBe('loop')
  })
})
