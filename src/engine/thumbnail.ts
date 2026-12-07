import type { ViewPreset } from './camera.ts'

/**
 * Thumbnail Generator specification. Every catalogue thumbnail is rendered from the display
 * scene with the same size, background, camera preset and model style, so cards look uniform.
 * See scripts/generate-thumbnails.ts and the hidden /__thumbnail/:slug route.
 */
export const THUMBNAIL_SPEC = {
  width: 640,
  height: 480,
  /** Card image aspect ratio (4:3). */
  aspect: 4 / 3,
  mimeType: 'image/webp',
  quality: 0.86,
  view: 'default' as ViewPreset,
  fov: 34,
  margin: 1.06,
  /** Upper limit checked by the content validator. */
  maxBytes: 200 * 1024,
} as const

export function thumbnailTime(duration: number, preferred?: number): number {
  if (preferred !== undefined && preferred >= 0 && preferred <= duration) return preferred
  return duration / 2
}
