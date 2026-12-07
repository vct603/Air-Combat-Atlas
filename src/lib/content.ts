import content from 'virtual:aca-content'
import type { Entry, GlossaryTerm } from '../schema/index.ts'

/** Read-only access to the content bundled with this build. */
export const CONTENT = content

const bySlug = new Map(content.entries.map((e) => [e.slug, e]))
const byId = new Map(content.entries.map((e) => [e.id, e]))
const termsById = new Map(content.glossary.map((t) => [t.id, t]))

export function getEntryBySlug(slug: string): Entry | undefined {
  return bySlug.get(slug)
}

export function getEntryById(id: string): Entry | undefined {
  return byId.get(id)
}

export function getTerm(id: string): GlossaryTerm | undefined {
  return termsById.get(id)
}

export function getModel(id: string) {
  return content.models.find((m) => m.id === id)
}

export function getAnimationMeta(id: string) {
  return content.animations.find((a) => a.id === id)
}

export const isPreview = content.mode === 'preview'
