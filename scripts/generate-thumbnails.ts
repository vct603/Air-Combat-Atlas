/**
 * Renders catalogue thumbnails from the display scene (spec: uniform thumbnails generated
 * from the same scene, camera and style).
 *
 *   node scripts/generate-thumbnails.ts [entry-id ...] [--all]
 *
 * Starts a Vite dev server in preview mode, opens the hidden /__thumbnail/:slug route in
 * headless Chromium (Playwright) and saves the canvas as public/thumbnails/<id>.webp.
 * Without ids, renders animated entries whose thumbnail file is missing; --all re-renders all.
 * Static entries keep their hand-made illustration.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { THUMBNAIL_SPEC } from '../src/engine/thumbnail.ts'
import { loadContent } from './lib/content.ts'

const root = process.cwd()
const argv = process.argv.slice(2)
const all = argv.includes('--all')
const requested = argv.filter((a) => !a.startsWith('--'))

const content = loadContent(root)
const animated = content.entries.filter((e) => e.animation)
const targets = animated.filter((entry) => {
  if (requested.length) return requested.includes(entry.id)
  return all || !existsSync(join(root, 'public', entry.thumbnail.src))
})
for (const id of requested) {
  if (!animated.some((e) => e.id === id)) console.warn(`skip ${id}: not an animated entry`)
}
if (targets.length === 0) {
  console.log('No thumbnails to render. Pass entry ids or --all to re-render.')
  process.exit(0)
}
for (const entry of targets) {
  if (!entry.thumbnail.src.endsWith('.webp')) {
    console.error(`${entry.id}: thumbnail.src must end with .webp for generated thumbnails`)
    process.exit(1)
  }
}

process.env.ACA_CONTENT_MODE = 'preview'
const server = await createServer({ root, logLevel: 'warn', server: { port: 0, strictPort: false } })
await server.listen()
const address = server.httpServer?.address()
const port = typeof address === 'object' && address ? address.port : 5173
const base = server.config.base.replace(/\/$/, '')

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({
  viewport: { width: THUMBNAIL_SPEC.width + 40, height: THUMBNAIL_SPEC.height + 40 },
  deviceScaleFactor: 1,
})
page.on('pageerror', (error) => console.error(`  page error: ${error.message}`))

let failed = 0
try {
  for (const entry of targets) {
    const url = `http://localhost:${port}${base}/__thumbnail/${entry.slug}`
    await page.goto(url)
    try {
      await page.waitForFunction(() => (window as { __ACA_THUMBNAIL_READY__?: boolean }).__ACA_THUMBNAIL_READY__ === true, null, { timeout: 30_000 })
    } catch {
      console.error(`✗ ${entry.id}: scene did not become ready`)
      failed++
      continue
    }
    let quality: number = THUMBNAIL_SPEC.quality
    let bytes: Buffer | undefined
    while (quality >= 0.5) {
      const dataUrl = await page.evaluate(
        ([type, q]) => document.querySelector<HTMLCanvasElement>('#thumbnail canvas')?.toDataURL(type, q) ?? '',
        [THUMBNAIL_SPEC.mimeType, quality] as const,
      )
      if (!dataUrl.startsWith(`data:${THUMBNAIL_SPEC.mimeType}`)) throw new Error('canvas export failed or WebP unsupported')
      bytes = Buffer.from(dataUrl.split(',')[1] ?? '', 'base64')
      if (bytes.length <= THUMBNAIL_SPEC.maxBytes) break
      quality -= 0.08
    }
    if (!bytes) continue
    const file = join(root, 'public', entry.thumbnail.src)
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(file, bytes)
    console.log(`✓ ${entry.thumbnail.src} (${Math.round(bytes.length / 1024)} KB, q=${quality.toFixed(2)})`)
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
