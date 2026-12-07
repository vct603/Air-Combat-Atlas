import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import type { z } from 'zod'
import {
  aircraftModelSchema,
  animationDataSchema,
  candidateIndexSchema,
  entrySchema,
  glossaryTermSchema,
  projectContributorsSchema,
  taxonomySchema,
  visibleStatuses,
} from '../../src/schema/index.ts'
import type {
  AircraftModel,
  AnimationMeta,
  CandidateIndex,
  ContentBundle,
  ContentMode,
  Entry,
  GlossaryTerm,
  Taxonomy,
} from '../../src/schema/index.ts'

/**
 * Reads every content file from disk and validates it against the schema.
 * Used by the Vite content plugin (build/dev) and by the CI validator.
 */

export interface LoadProblem {
  file: string
  message: string
}

export interface LoadedContent {
  entries: Entry[]
  glossary: GlossaryTerm[]
  models: AircraftModel[]
  taxonomy: Taxonomy
  animations: AnimationMeta[]
  candidates: CandidateIndex
  projectContributors: ContentBundle['projectContributors']
  /** Absolute paths of all files read, for watch mode. */
  files: string[]
  problems: LoadProblem[]
}

export function contentPaths(root: string) {
  return {
    entries: join(root, 'src/data/entries'),
    glossary: join(root, 'src/data/glossary'),
    models: join(root, 'src/data/models'),
    taxonomy: join(root, 'src/data/taxonomy.json'),
    candidates: join(root, 'src/data/candidates.json'),
    contributors: join(root, 'src/data/contributors.json'),
    animations: join(root, 'public/animations'),
    public: join(root, 'public'),
  }
}

function listJson(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => join(dir, name))
}

function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.length ? issue.path.join('.') : '(root)'}: ${issue.message}`)
    .join('; ')
}

export function loadContent(root: string): LoadedContent {
  const paths = contentPaths(root)
  const problems: LoadProblem[] = []
  const files: string[] = []

  function parseFile<T>(file: string, schema: z.ZodType<T>): T | undefined {
    files.push(file)
    const rel = relative(root, file)
    let raw: unknown
    try {
      raw = JSON.parse(readFileSync(file, 'utf8'))
    } catch (error) {
      problems.push({ file: rel, message: `invalid JSON: ${(error as Error).message}` })
      return undefined
    }
    const result = schema.safeParse(raw)
    if (!result.success) {
      problems.push({ file: rel, message: formatZodError(result.error) })
      return undefined
    }
    return result.data
  }

  function parseDir<T extends { id: string }>(dir: string, schema: z.ZodType<T>): T[] {
    const items: T[] = []
    for (const file of listJson(dir)) {
      const item = parseFile(file, schema)
      if (!item) continue
      const expected = basename(file, '.json')
      if (item.id !== expected) {
        problems.push({ file: relative(root, file), message: `id "${item.id}" must match file name "${expected}"` })
        continue
      }
      items.push(item)
    }
    return items
  }

  const entries = parseDir(paths.entries, entrySchema)
  const glossary = parseDir(paths.glossary, glossaryTermSchema)
  const models = parseDir(paths.models, aircraftModelSchema)
  const taxonomy = parseFile(paths.taxonomy, taxonomySchema) ?? {
    schemaVersion: 1 as const,
    eras: [],
    categories: [],
    licenses: [],
  }
  const candidates = parseFile(paths.candidates, candidateIndexSchema) ?? {
    schemaVersion: 1 as const,
    candidates: [],
  }
  const projectContributors =
    parseFile(paths.contributors, projectContributorsSchema)?.contributors ?? []

  const animations: AnimationMeta[] = []
  for (const animation of parseDir(paths.animations, animationDataSchema)) {
    animations.push({
      id: animation.id,
      duration: animation.duration,
      fps: animation.fps,
      tracks: animation.tracks.map((t) => (t.label ? { id: t.id, label: t.label } : { id: t.id })),
    })
  }

  return { entries, glossary, models, taxonomy, animations, candidates, projectContributors, files, problems }
}

/** Keeps only what a given content mode may ship. Drafts never reach a `published` bundle. */
export function bundleForMode(content: LoadedContent, mode: ContentMode): ContentBundle {
  const statuses = visibleStatuses(mode)
  const entries = content.entries.filter((e) => statuses.has(e.status))
  const visibleIds = new Set(entries.map((e) => e.id))
  const glossary = content.glossary.filter((t) => statuses.has(t.status))
  const visibleTerms = new Set(glossary.map((t) => t.id))
  const stripNotes = mode === 'published'

  return {
    mode,
    entries: entries.map((entry) => {
      const cleaned: Entry = {
        ...entry,
        related: entry.related.filter((id) => visibleIds.has(id)),
        glossaryTerms: entry.glossaryTerms.filter((id) => visibleTerms.has(id)),
      }
      if (stripNotes) delete cleaned.reviewNotes
      return cleaned
    }),
    glossary: glossary.map((term) => {
      const cleaned: GlossaryTerm = {
        ...term,
        relatedEntries: term.relatedEntries.filter((id) => visibleIds.has(id)),
        relatedTerms: term.relatedTerms.filter((id) => visibleTerms.has(id)),
      }
      if (stripNotes) delete cleaned.reviewNotes
      return cleaned
    }),
    models: content.models,
    taxonomy: content.taxonomy,
    animations: content.animations,
    projectContributors: content.projectContributors,
  }
}

export function assetExists(root: string, assetPath: string): boolean {
  const file = join(contentPaths(root).public, assetPath)
  return existsSync(file) && statSync(file).isFile()
}
