import { z } from 'zod'
import type { AnimationMeta } from './animation.ts'
import { contributorSchema } from './common.ts'
import type { Entry } from './entry.ts'
import type { GlossaryTerm } from './glossary.ts'
import type { AircraftModel } from './model.ts'
import type { Taxonomy } from './taxonomy.ts'

export const CONTENT_MODES = ['published', 'preview'] as const
/**
 * - `published`: only `published` entries are bundled (production).
 * - `preview`: `draft`, `review` and `published` entries are bundled and clearly marked.
 */
export type ContentMode = (typeof CONTENT_MODES)[number]

export const projectContributorsSchema = z.strictObject({
  schemaVersion: z.literal(1),
  contributors: z.array(contributorSchema),
})

/** The content shipped with a build (exported by the `virtual:aca-content` module). */
export interface ContentBundle {
  mode: ContentMode
  entries: Entry[]
  glossary: GlossaryTerm[]
  models: AircraftModel[]
  taxonomy: Taxonomy
  animations: AnimationMeta[]
  /** People credited for work outside individual entries (code, design, governance…). */
  projectContributors: z.infer<typeof projectContributorsSchema>['contributors']
}

/** Statuses visible in a given content mode. */
export function visibleStatuses(mode: ContentMode): ReadonlySet<Entry['status']> {
  return mode === 'published'
    ? new Set(['published'])
    : new Set(['draft', 'review', 'published'])
}
