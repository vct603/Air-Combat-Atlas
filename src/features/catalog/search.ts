import Fuse from 'fuse.js'
import type { Entry } from '../../schema/entry.ts'

/**
 * Catalogue search over both languages, aliases, abbreviations and tags, tolerant of typos,
 * spacing, hyphens and full-width characters (e.g. "splits", "Ｓｐｌｉｔ－Ｓ", "殷麥曼").
 */

export function normalizeQuery(value: string): string {
  return value.normalize('NFKC').toLowerCase().trim()
}

function compact(value: string): string {
  return normalizeQuery(value).replace(/[\s\-_'’.·・()（）]/g, '')
}

interface SearchDoc {
  id: string
  zh: string
  en: string
  aliases: string[]
  tags: string[]
  compact: string[]
}

export interface SearchIndex {
  search(query: string): string[]
}

export function createSearchIndex(entries: readonly Entry[]): SearchIndex {
  const docs: SearchDoc[] = entries.map((entry) => {
    const names = [entry.name['zh-TW'], entry.name.en, ...entry.aliases]
    return {
      id: entry.id,
      zh: normalizeQuery(entry.name['zh-TW']),
      en: normalizeQuery(entry.name.en),
      aliases: entry.aliases.map(normalizeQuery),
      tags: entry.tags.map(normalizeQuery),
      compact: names.map(compact).filter(Boolean),
    }
  })
  const fuse = new Fuse(docs, {
    keys: [
      { name: 'zh', weight: 3 },
      { name: 'en', weight: 3 },
      { name: 'aliases', weight: 2 },
      { name: 'compact', weight: 2 },
      { name: 'tags', weight: 1 },
    ],
    threshold: 0.34,
    ignoreLocation: true,
    includeScore: true,
  })

  return {
    search(query) {
      const q = normalizeQuery(query)
      if (!q) return docs.map((d) => d.id)
      const c = compact(q)
      // Exact substring matches on any name rank first; fuzzy matches follow.
      const exact = docs.filter((d) => d.compact.some((name) => name.includes(c))).map((d) => d.id)
      const fuzzy = fuse.search(q).map((r) => r.item.id)
      const compactFuzzy = c !== q ? fuse.search(c).map((r) => r.item.id) : []
      return [...new Set([...exact, ...fuzzy, ...compactFuzzy])]
    },
  }
}
