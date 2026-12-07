import { z } from 'zod'
import { idSchema, localizedTextSchema } from './common.ts'

export const ANIMATION_SCHEMA_VERSION = 1

/** One keyframe: [time, x, y, z, qx, qy, qz, qw]. Positions in scene units, quaternion in world frame. */
export const keyframeSchema = z.tuple([
  z.number().min(0),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
])
export type Keyframe = z.infer<typeof keyframeSchema>

export const animationTrackSchema = z.strictObject({
  id: idSchema,
  label: localizedTextSchema(60).optional(),
  keyframes: z.array(keyframeSchema).min(2).max(20000),
})

/**
 * Pre-defined, schematic animation resource stored in public/animations/<id>.json.
 * The engine only interpolates keyframes; it never simulates flight physics.
 */
export const animationDataSchema = z.strictObject({
  schemaVersion: z.literal(ANIMATION_SCHEMA_VERSION),
  id: idSchema,
  fps: z.number().int().min(1).max(240),
  duration: z.number().positive().max(600),
  tracks: z.array(animationTrackSchema).min(1).max(16),
  source: z.strictObject({
    generator: z.string().max(200),
    recipe: z.string().max(200).optional(),
  }),
  license: z.strictObject({
    license: z.string().min(1).max(64),
    author: z.string().min(1).max(200),
  }),
})

export type AnimationData = z.infer<typeof animationDataSchema>

/** Lightweight description of an animation resource, bundled with the site content. */
export interface AnimationMeta {
  id: string
  duration: number
  fps: number
  tracks: { id: string; label?: { 'zh-TW': string; en: string } }[]
}
