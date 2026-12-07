import { z } from 'zod'

/** Languages supported by the first release. Order matters: the first is the primary language. */
export const LOCALES = ['zh-TW', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const ENTRY_STATUSES = ['draft', 'review', 'published', 'archived'] as const
export type EntryStatus = (typeof ENTRY_STATUSES)[number]

/** Lower-case kebab-case identifier. Used for ids, slugs and asset ids. */
export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const idSchema = z.string().min(2).max(64).regex(ID_PATTERN, 'must be lower-case kebab-case')

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be an ISO date (YYYY-MM-DD)')

export const statusSchema = z.enum(ENTRY_STATUSES)

/** Text available in every supported language. Drafts may leave a language empty. */
export const localizedTextSchema = (max = 200) =>
  z.strictObject({
    'zh-TW': z.string().max(max),
    en: z.string().max(max),
  })
export type LocalizedText = z.infer<ReturnType<typeof localizedTextSchema>>

/**
 * Path of a static asset relative to the site root (the `public/` folder).
 * Only known asset folders and file types are accepted; `..` is rejected.
 */
export const ASSET_PATH_PATTERN =
  /^(thumbnails|illustrations|models|animations)\/[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*\.(webp|png|svg|glb|json)$/
export const assetPathSchema = z
  .string()
  .max(160)
  .regex(ASSET_PATH_PATTERN, 'must be a path under thumbnails/, illustrations/, models/ or animations/')
  .refine((value) => !value.includes('..'), 'must not contain ".."')

export const httpsUrlSchema = z
  .string()
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value)
      return url.protocol === 'https:' && !url.username && !url.password
    } catch {
      return false
    }
  }, 'must be an https:// URL without credentials')

export const vec3Schema = z.tuple([z.number(), z.number(), z.number()])

/**
 * A source supporting one or more claims of an entry.
 * Either `url` or `publication` must identify where the source can be found.
 */
export const referenceSchema = z
  .strictObject({
    id: idSchema,
    author: z.string().min(1).max(200),
    title: z.string().min(1).max(300),
    year: z.number().int().min(1800).max(2100).nullable(),
    publication: z.string().max(300).optional(),
    url: httpsUrlSchema.optional(),
    accessed: isoDateSchema.optional(),
    claim: z.string().min(1).max(500),
  })
  .refine((ref) => Boolean(ref.url || ref.publication), {
    message: 'either url or publication is required',
    path: ['publication'],
  })
export type Reference = z.infer<typeof referenceSchema>

/** Licence record for one asset of an entry (its text, animation, thumbnail, model…). */
export const licenseRecordSchema = z.strictObject({
  asset: z.string().min(1).max(160),
  license: z.string().min(1).max(64),
  author: z.string().min(1).max(200),
  source: z.string().max(300).optional(),
  attribution: z.string().max(500).optional(),
})
export type LicenseRecord = z.infer<typeof licenseRecordSchema>

export const CONTRIBUTOR_ROLES = [
  'author',
  'reviewer',
  'translator',
  'animator',
  'illustrator',
  'developer',
  'maintainer',
  'founder',
] as const

export const contributorSchema = z.strictObject({
  name: z.string().min(1).max(100),
  github: z
    .string()
    .regex(/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/, 'must be a GitHub username')
    .optional(),
  roles: z.array(z.enum(CONTRIBUTOR_ROLES)).max(8).default([]),
})
export type Contributor = z.infer<typeof contributorSchema>
