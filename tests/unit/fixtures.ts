import { aircraftModelSchema, animationDataSchema, entrySchema, glossaryTermSchema, taxonomySchema } from '../../src/schema/index.ts'
import type { AnimationMeta, Entry, RuleContext } from '../../src/schema/index.ts'
import taxonomyJson from '../../src/data/taxonomy.json'

/** Real repository content, parsed with the same schemas as the build. */
const entryFiles = import.meta.glob('../../src/data/entries/*.json', { eager: true, import: 'default' })
const glossaryFiles = import.meta.glob('../../src/data/glossary/*.json', { eager: true, import: 'default' })
const modelFiles = import.meta.glob('../../src/data/models/*.json', { eager: true, import: 'default' })
const animationFiles = import.meta.glob('../../public/animations/*.json', { eager: true, import: 'default' })

export const files = { entryFiles, glossaryFiles, modelFiles, animationFiles }
export const entries = Object.values(entryFiles).map((raw) => entrySchema.parse(raw))
export const glossary = Object.values(glossaryFiles).map((raw) => glossaryTermSchema.parse(raw))
export const models = Object.values(modelFiles).map((raw) => aircraftModelSchema.parse(raw))
export const taxonomy = taxonomySchema.parse(taxonomyJson)
export const animations: AnimationMeta[] = Object.values(animationFiles).map((raw) => {
  const data = animationDataSchema.parse(raw)
  return { id: data.id, duration: data.duration, fps: data.fps, tracks: data.tracks.map((t) => ({ id: t.id })) }
})

export function context(overrides: Partial<RuleContext> = {}): RuleContext {
  return { entries, glossary, models, taxonomy, animations, ...overrides }
}

export function entry(id: string): Entry {
  const found = entries.find((e) => e.id === id)
  if (!found) throw new Error(`fixture entry ${id} not found`)
  return structuredClone(found)
}
