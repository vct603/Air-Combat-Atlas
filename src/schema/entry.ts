import { z } from 'zod'
import {
  assetPathSchema,
  contributorSchema,
  idSchema,
  isoDateSchema,
  licenseRecordSchema,
  localizedTextSchema,
  referenceSchema,
  statusSchema,
  vec3Schema,
} from './common.ts'

export const ENTRY_SCHEMA_VERSION = 1

export const TEXT_LIMITS = {
  name: 120,
  description: 2000,
  history: 6000,
  principles: 6000,
  annotation: 240,
  alt: 300,
} as const

export const annotationAnchorSchema = z.discriminatedUnion('type', [
  /** Follows an aircraft track while the annotation is visible. */
  z.strictObject({ type: z.literal('follow'), track: idSchema }),
  /** Pinned to the point a track passes through at `time` seconds. */
  z.strictObject({ type: z.literal('path'), track: idSchema, time: z.number().min(0) }),
  /** Fixed world position in scene units. */
  z.strictObject({ type: z.literal('world'), position: vec3Schema }),
])

export const annotationSchema = z
  .strictObject({
    id: idSchema,
    start: z.number().min(0),
    end: z.number().min(0),
    text: localizedTextSchema(TEXT_LIMITS.annotation),
    anchor: annotationAnchorSchema,
  })
  .refine((a) => a.end >= a.start, { message: 'end must be >= start', path: ['end'] })
export type Annotation = z.infer<typeof annotationSchema>

export const entryAnimationSchema = z.strictObject({
  /** File name (without extension) in public/animations. */
  id: idSchema,
  /** Time (s) shown in the generated thumbnail. Defaults to the middle of the clip. */
  thumbnailTime: z.number().min(0).optional(),
})

export const entrySchema = z.strictObject({
  schemaVersion: z.literal(ENTRY_SCHEMA_VERSION),
  id: idSchema,
  slug: idSchema,
  name: localizedTextSchema(TEXT_LIMITS.name),
  aliases: z.array(z.string().min(1).max(80)).max(30),
  eras: z.array(idSchema).min(1).max(4),
  categories: z.array(idSchema).min(1).max(6),
  tags: z.array(z.string().min(1).max(40)).max(20),
  description: localizedTextSchema(TEXT_LIMITS.description),
  history: localizedTextSchema(TEXT_LIMITS.history),
  principles: localizedTextSchema(TEXT_LIMITS.principles),
  thumbnail: z.strictObject({
    src: assetPathSchema,
    alt: localizedTextSchema(TEXT_LIMITS.alt),
  }),
  /** `null` means the entry uses a static illustration (its thumbnail) instead of a 3D animation. */
  animation: entryAnimationSchema.nullable(),
  /** Display model ids (see src/data/models). The first is the default. Appearance only. */
  aircraft: z.array(idSchema).max(10),
  annotations: z.array(annotationSchema).max(50),
  related: z.array(idSchema).max(20),
  glossaryTerms: z.array(idSchema).max(30).default([]),
  references: z.array(referenceSchema).max(50),
  licenses: z.array(licenseRecordSchema).max(30),
  contributors: z.array(contributorSchema).max(50),
  status: statusSchema,
  updatedAt: isoDateSchema,
  /** True when text was drafted with AI assistance. Disclosed publicly; never replaces sources. */
  aiAssisted: z.boolean().default(false),
  /** Internal notes for reviewers. Shown only in preview builds and Atlas Studio. */
  reviewNotes: z.string().max(2000).optional(),
})

export type Entry = z.infer<typeof entrySchema>
export type EntryInput = z.input<typeof entrySchema>
