/**
 * Text safety rules shared by Atlas Studio (in the browser) and the CI validator (in Node).
 *
 * Contributed text is Markdown rendered without raw HTML. These checks reject markup and
 * unsafe links early so that problems are reported to the contributor instead of being
 * silently dropped at render time.
 */

export const MAX_EXTERNAL_LINKS_PER_FIELD = 5

export type TextSafetyProblem =
  | { code: 'html'; detail: string }
  | { code: 'unsafe-link'; detail: string }
  | { code: 'too-many-links'; detail: string }
  | { code: 'control-chars'; detail: string }

/**
 * Raw HTML: tags, comments, doctype or processing instructions. Plain comparisons such as
 * "a < b" and `<https://…>` Markdown autolinks are not HTML.
 */
const HTML_PATTERN = /<\/?[a-zA-Z][\w:-]*(?:\s[^>]*)?\/?>|<!--|<![a-zA-Z]|<\?[a-zA-Z]/
const HTML_STRIP = /<\/?[a-zA-Z][\w:-]*(?:\s[^>]*)?\/?>|<!--[\s\S]*?(?:-->|$)|<![a-zA-Z][^>]*>|<\?[\s\S]*?(?:\?>|$)/g
const MARKDOWN_LINK = /\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g
const AUTOLINK = /<(https?:\/\/[^>\s]+)>/g
const BARE_URL = /(?<![(<])\b((?:https?|ftp|javascript|data|vbscript|file):[^\s)>\]]+)/gi
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/

export type LinkKind = 'internal' | 'external'

/** Classifies a link target. Returns `null` for anything that is not allowed. */
export function classifyLink(href: string): LinkKind | null {
  const value = href.trim()
  if (value.startsWith('#')) return 'internal'
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return 'internal'
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return 'external'
  } catch {
    // not an absolute URL
  }
  return null
}

export function extractLinks(text: string): string[] {
  const links: string[] = []
  for (const match of text.matchAll(MARKDOWN_LINK)) links.push(match[1] ?? '')
  for (const match of text.matchAll(AUTOLINK)) links.push(match[1] ?? '')
  const withoutMarkdown = text.replace(MARKDOWN_LINK, '').replace(AUTOLINK, '')
  for (const match of withoutMarkdown.matchAll(BARE_URL)) links.push(match[1] ?? '')
  return links
}

export function checkTextSafety(text: string): TextSafetyProblem[] {
  const problems: TextSafetyProblem[] = []
  const html = HTML_PATTERN.exec(text)
  if (html) problems.push({ code: 'html', detail: html[0].slice(0, 40) })
  if (CONTROL_CHARS.test(text)) problems.push({ code: 'control-chars', detail: '' })

  let external = 0
  for (const link of extractLinks(text)) {
    const kind = classifyLink(link)
    if (kind === null) problems.push({ code: 'unsafe-link', detail: link.slice(0, 80) })
    else if (kind === 'external') external += 1
  }
  if (external > MAX_EXTERNAL_LINKS_PER_FIELD) {
    problems.push({ code: 'too-many-links', detail: String(external) })
  }
  return problems
}

/**
 * Cleans untrusted plain text typed or pasted into Atlas Studio: removes HTML tags,
 * bidi/control characters and normalises line endings. Markdown syntax is kept.
 */
export function sanitizeText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(HTML_STRIP, '')
    .replace(new RegExp(CONTROL_CHARS.source, 'g'), '')
}
