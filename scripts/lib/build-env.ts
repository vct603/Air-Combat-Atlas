import type { ContentMode } from '../../src/schema/bundle.ts'

/** Default repository used for "edit on GitHub" links when the build does not provide one. */
export const DEFAULT_REPOSITORY = 'vct603/Air-Combat-Atlas'

export function resolveContentMode(value: string | undefined, command: 'build' | 'serve'): ContentMode {
  if (value === 'published' || value === 'preview') return value
  if (value) throw new Error(`ACA_CONTENT_MODE must be "published" or "preview", got "${value}"`)
  return command === 'serve' ? 'preview' : 'published'
}

export function resolveRepository(value: string | undefined): string {
  if (value && /^[\w.-]+\/[\w.-]+$/.test(value)) return value
  return process.env.GITHUB_REPOSITORY ?? DEFAULT_REPOSITORY
}
