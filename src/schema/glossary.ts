import { z } from 'zod'
import {
  contributorSchema,
  idSchema,
  isoDateSchema,
  localizedTextSchema,
  referenceSchema,
  statusSchema,
} from './common.ts'

export const GLOSSARY_SCHEMA_VERSION = 1

export const glossaryTermSchema = z.strictObject({
  schemaVersion: z.literal(GLOSSARY_SCHEMA_VERSION),
  id: idSchema,
  term: localizedTextSchema(120),
  aliases: z.array(z.string().min(1).max(80)).max(20),
  definition: localizedTextSchema(3000),
  relatedEntries: z.array(idSchema).max(20).default([]),
  relatedTerms: z.array(idSchema).max(20).default([]),
  references: z.array(referenceSchema).max(20),
  contributors: z.array(contributorSchema).max(30),
  status: statusSchema,
  updatedAt: isoDateSchema,
  aiAssisted: z.boolean().default(false),
  reviewNotes: z.string().max(2000).optional(),
})

export type GlossaryTerm = z.infer<typeof glossaryTermSchema>
