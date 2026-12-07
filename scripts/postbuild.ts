/**
 * Post-build step for static hosting (GitHub Pages, Cloudflare Pages, any static server).
 *
 * Writes an index.html for every known route so deep links work without server rewrites,
 * with a route-specific <title> and description for link previews and search engines.
 * Also writes 404.html (SPA fallback), .nojekyll and, when ACA_SITE_URL is set, sitemap.xml.
 * Preview builds get a robots.txt that disallows crawling (their pages also carry noindex).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

interface Manifest {
  mode: 'published' | 'preview'
  entries: { id: string; slug: string; name: Record<'zh-TW' | 'en', string>; description: Record<'zh-TW' | 'en', string> }[]
}

const SITE_NAME = 'Air Combat Atlas'
const dist = join(process.cwd(), 'dist')
const indexFile = join(dist, 'index.html')
if (!existsSync(indexFile)) {
  console.error('dist/index.html not found — run vite build first.')
  process.exit(1)
}
const template = readFileSync(indexFile, 'utf8')
const manifest = JSON.parse(readFileSync(join(dist, 'aca-manifest.json'), 'utf8')) as Manifest

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function page(title: string | null, description?: string): string {
  let html = template.replace(/<title>[^<]*<\/title>/, `<title>${escape(title ? `${title} · ${SITE_NAME}` : SITE_NAME)}</title>`)
  if (description) {
    html = html.replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${escape(description)}$2`)
  }
  return html
}

function write(route: string, html: string) {
  const file = join(dist, route, 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

const staticRoutes: [string, string][] = [
  ['glossary', '名詞解釋 Glossary'],
  ['about', '關於 About'],
  ['changelog', '更新紀錄 Changelog'],
  ['contributors', '貢獻者 Contributors'],
  ['studio', 'Atlas Studio'],
]
for (const [route, title] of staticRoutes) write(route, page(title))

for (const entry of manifest.entries) {
  const title = [entry.name.en, entry.name['zh-TW']].filter(Boolean).join(' ')
  const description = entry.description['zh-TW'].replace(/[*_`#>[\]()]/g, '').slice(0, 160)
  write(`maneuver/${entry.slug}`, page(title, description))
}

writeFileSync(join(dist, '404.html'), page(null))
writeFileSync(join(dist, '.nojekyll'), '')
if (manifest.mode === 'preview') writeFileSync(join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /\n')

const siteUrl = process.env.ACA_SITE_URL?.replace(/\/+$/, '')
if (siteUrl && manifest.mode === 'published') {
  const urls = ['', ...staticRoutes.filter(([r]) => r !== 'studio').map(([r]) => `${r}/`), ...manifest.entries.map((e) => `maneuver/${e.slug}/`)]
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((path) => `  <url><loc>${escape(`${siteUrl}/${path}`)}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n')
  writeFileSync(join(dist, 'sitemap.xml'), xml)
}

console.log(
  `postbuild: ${staticRoutes.length} pages + ${manifest.entries.length} maneuver pages (${manifest.mode}), 404.html, .nojekyll${siteUrl && manifest.mode === 'published' ? ', sitemap.xml' : ''}`,
)
