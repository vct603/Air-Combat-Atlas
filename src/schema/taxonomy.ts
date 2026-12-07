import { z } from 'zod'
import { idSchema, localizedTextSchema } from './common.ts'

export const taxonomySchema = z.strictObject({
  schemaVersion: z.literal(1),
  eras: z
    .array(
      z.strictObject({
        id: idSchema,
        label: localizedTextSchema(60),
        description: localizedTextSchema(300),
      }),
    )
    .min(1),
  categories: z
    .array(
      z.strictObject({
        id: idSchema,
        label: localizedTextSchema(60),
        description: localizedTextSchema(300),
      }),
    )
    .min(1),
  /**
   * Licences the automated checks recognise. Anything else is flagged for a human decision.
   * Recognition is not approval: reviewers still confirm every asset's licence manually.
   */
  licenses: z
    .array(
      z.strictObject({
        id: z.string().min(1).max(64),
        name: z.string().min(1).max(120),
        url: z.string().max(300).optional(),
      }),
    )
    .min(1),
})

export type Taxonomy = z.infer<typeof taxonomySchema>
