import { describe, expect, it } from 'vitest'
import { checkTextSafety, classifyLink, MAX_EXTERNAL_LINKS_PER_FIELD, sanitizeText } from '../../src/lib/text-safety.ts'

const codes = (text: string) => checkTextSafety(text).map((p) => p.code)

describe('text safety', () => {
  it('accepts ordinary Markdown, comparisons and safe links', () => {
    expect(codes('**Lift** < weight when n < 1, see [FAA](https://www.faa.gov/) and <https://example.org/a>.')).toEqual([])
    expect(codes('攻角 < 臨界攻角，參見 [名詞](/glossary#stall)。')).toEqual([])
  })

  it('rejects raw HTML', () => {
    expect(codes('<script>alert(1)</script>')).toContain('html')
    expect(codes('text <img src=x onerror=alert(1)> more')).toContain('html')
    expect(codes('<!-- hidden -->')).toContain('html')
  })

  it('rejects unsafe link targets', () => {
    expect(codes('[x](javascript:alert(1))')).toContain('unsafe-link')
    expect(codes('[x](http://insecure.example)')).toContain('unsafe-link')
    expect(codes('[x](https://user:pass@example.com)')).toContain('unsafe-link')
    expect(codes('[x](//evil.example)')).toContain('unsafe-link')
    expect(codes('data:text/html;base64,AAAA')).toContain('unsafe-link')
  })

  it('limits external links per field', () => {
    const many = Array.from({ length: MAX_EXTERNAL_LINKS_PER_FIELD + 1 }, (_, i) => `[l${i}](https://e.example/${i})`).join(' ')
    expect(codes(many)).toContain('too-many-links')
  })

  it('rejects control and bidirectional override characters', () => {
    expect(codes('abc‮def')).toContain('control-chars')
    expect(codes('abc\u0007')).toContain('control-chars')
  })

  it('classifies links', () => {
    expect(classifyLink('/maneuver/loop')).toBe('internal')
    expect(classifyLink('#section')).toBe('internal')
    expect(classifyLink('https://example.org')).toBe('external')
    expect(classifyLink('mailto:a@b.c')).toBeNull()
  })

  it('sanitizes pasted text without touching Markdown', () => {
    expect(sanitizeText('a <b>bold</b>\r\nline‮')).toBe('a bold\nline')
    expect(sanitizeText('x < y and **z**')).toBe('x < y and **z**')
  })
})
