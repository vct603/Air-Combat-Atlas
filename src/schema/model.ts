import { z } from 'zod'
import { assetPathSchema, idSchema, licenseRecordSchema, localizedTextSchema } from './common.ts'

export const PROCEDURAL_STYLES = ['jet', 'prop', 'trainer'] as const
export type ProceduralStyle = (typeof PROCEDURAL_STYLES)[number]

/**
 * A display model. Models only change appearance; they never imply real aircraft performance.
 * - `procedural`: generated in code from simple shapes (no external asset).
 * - `gltf`: a GLB file under public/models, normalised to the engine's body frame at load time.
 */
export const aircraftModelSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    schemaVersion: z.literal(1),
    kind: z.literal('procedural'),
    id: idSchema,
    name: localizedTextSchema(80),
    style: z.enum(PROCEDURAL_STYLES),
    license: licenseRecordSchema,
  }),
  z.strictObject({
    schemaVersion: z.literal(1),
    kind: z.literal('gltf'),
    id: idSchema,
    name: localizedTextSchema(80),
    file: assetPathSchema,
    /** Fallback procedural style shown while loading or if loading fails. */
    fallbackStyle: z.enum(PROCEDURAL_STYLES),
    license: licenseRecordSchema,
  }),
])

export type AircraftModel = z.infer<typeof aircraftModelSchema>
