import { sanitizeText } from '../../lib/text-safety.ts'
import type { Candidate } from '../../schema/candidates.ts'
import { ENTRY_SCHEMA_VERSION, entrySchema, type Entry } from '../../schema/entry.ts'

const EMPTY = () => ({ 'zh-TW': '', en: '' })

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function newEntryTemplate(): Entry {
  return {
    schemaVersion: ENTRY_SCHEMA_VERSION,
    id: '',
    slug: '',
    name: EMPTY(),
    aliases: [],
    eras: [],
    categories: [],
    tags: [],
    description: EMPTY(),
    history: EMPTY(),
    principles: EMPTY(),
    thumbnail: { src: 'thumbnails/new-entry.webp', alt: EMPTY() },
    animation: null,
    aircraft: [],
    annotations: [],
    related: [],
    glossaryTerms: [],
    references: [],
    licenses: [{ asset: 'text', license: 'CC-BY-SA-4.0', author: '' }],
    contributors: [],
    status: 'draft',
    updatedAt: today(),
    aiAssisted: false,
  }
}

export function entryFromCandidate(candidate: Candidate): Entry {
  return {
    ...newEntryTemplate(),
    id: candidate.id,
    slug: candidate.id,
    name: { ...candidate.name },
    aliases: [...candidate.aliases],
    eras: [...candidate.eras],
    categories: [...candidate.categories],
    thumbnail: { src: `thumbnails/${candidate.id}.webp`, alt: EMPTY() },
  }
}

/** Deep copy with every string sanitised (used for imports and existing entries). */
export function sanitizeDeep<T>(value: T): T {
  if (typeof value === 'string') return sanitizeText(value) as T
  if (Array.isArray(value)) return value.map(sanitizeDeep) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, sanitizeDeep(v)])) as T
  }
  return value
}

/** Merges an imported object onto the template so missing fields do not break the form. */
export function entryFromImport(raw: unknown): Entry {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('not a JSON object')
  const record = raw as Record<string, unknown>
  if (typeof record.id !== 'string' || typeof record.name !== 'object') throw new Error('not an Air Combat Atlas entry (missing id or name)')
  // Unknown fields are dropped; invalid values stay so the validation panel can explain them.
  const known = Object.fromEntries(Object.entries(record).filter(([key]) => key in entrySchema.shape))
  return { ...newEntryTemplate(), ...(sanitizeDeep(known) as Partial<Entry>) } as Entry
}

/** Trims list items and drops empty ones; the form keeps them while typing. */
export function cleanEntry(entry: Entry): Entry {
  const clean = (list: string[]) => list.map((v) => v.trim()).filter(Boolean)
  return {
    ...entry,
    id: entry.id.trim(),
    slug: entry.slug.trim(),
    aliases: clean(entry.aliases),
    tags: clean(entry.tags),
    references: entry.references.map((ref) => {
      const copy = { ...ref }
      if (!copy.url) delete copy.url
      if (!copy.publication) delete copy.publication
      if (!copy.accessed) delete copy.accessed
      return copy
    }),
    licenses: entry.licenses.map((l) => {
      const copy = { ...l }
      if (!copy.source) delete copy.source
      if (!copy.attribution) delete copy.attribution
      return copy
    }),
    contributors: entry.contributors.map((c) => {
      const copy = { ...c }
      if (!copy.github) delete copy.github
      return copy
    }),
    reviewNotes: entry.reviewNotes?.trim() ? entry.reviewNotes : undefined,
  }
}

/** Serialises with the schema's key order, so exported files diff cleanly. */
export function serializeEntry(entry: Entry): string {
  const ordered: Record<string, unknown> = {}
  for (const key of Object.keys(entrySchema.shape)) {
    const value = (entry as Record<string, unknown>)[key]
    if (value !== undefined) ordered[key] = value
  }
  return `${JSON.stringify(ordered, null, 2)}\n`
}
