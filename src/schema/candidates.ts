import { z } from 'zod'
import { idSchema, localizedTextSchema } from './common.ts'

export const CANDIDATE_STATUSES = [
  'candidate',
  'researching',
  'merged',
  'rejected',
  'entry',
] as const

/**
 * Planning index of possible entries. Names and groupings are unverified proposals: a candidate
 * becomes an entry only after alias merging, era research, source checks and licensing.
 */
export const candidateSchema = z.strictObject({
  id: idSchema,
  name: localizedTextSchema(120),
  aliases: z.array(z.string().max(80)).max(20).default([]),
  eras: z.array(idSchema).max(4).default([]),
  categories: z.array(idSchema).max(6),
  status: z.enum(CANDIDATE_STATUSES),
  /** Entry id when status is `entry`, or the candidate it was merged into when `merged`. */
  target: idSchema.optional(),
  /** `extra-review`: touches combat history and must stay historical and non-operational. */
  sensitivity: z.enum(['normal', 'extra-review']).default('normal'),
  notes: z.string().max(500).optional(),
})

export const candidateIndexSchema = z.strictObject({
  schemaVersion: z.literal(1),
  candidates: z.array(candidateSchema),
})

export type Candidate = z.infer<typeof candidateSchema>
export type CandidateIndex = z.infer<typeof candidateIndexSchema>
