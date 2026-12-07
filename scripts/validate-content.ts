/**
 * Content validator (CI and `npm run validate`).
 *
 *   node scripts/validate-content.ts [--mode=all|preview|published] [--strict] [--report=file.md] [--lang=zh-TW|en]
 *
 * - Schema: every JSON file under src/data and public/animations must parse.
 * - Rules: cross references, taxonomy, licences, translations, text safety (src/schema/rules.ts).
 * - Files: asset existence, size and dimensions, SVG safety, unused assets, candidate index.
 * - `--mode=published` checks only what a production build would ship; `--strict` makes
 *   warnings fail the run. Exit code 1 when any error remains.
 */
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { imageSize } from 'image-size'
import { THUMBNAIL_SPEC } from '../src/engine/thumbnail.ts'
import { checkAll, formatIssue, type Issue } from '../src/schema/rules.ts'
import { assetExists, bundleForMode, contentPaths, loadContent } from './lib/content.ts'

type Mode = 'all' | 'preview' | 'published'
interface Finding {
  level: 'error' | 'warning'
  where: string
  message: string
}

const args = new Map(
  process.argv.slice(2).map((arg) => {
    const [key, value] = arg.replace(/^--/, '').split('=')
    return [key ?? '', value ?? 'true'] as const
  }),
)
const mode = (args.get('mode') ?? 'all') as Mode
const strict = args.get('strict') === 'true'
const reportPath = args.get('report')
const lang = args.get('lang') === 'en' ? 'en' : 'zh-TW'
if (!['all', 'preview', 'published'].includes(mode)) {
  console.error(`Unknown --mode=${mode} (use all, preview or published)`)
  process.exit(2)
}

const LIMITS = {
  thumbnailBytes: THUMBNAIL_SPEC.maxBytes,
  illustrationBytes: 400 * 1024,
  animationBytes: 512 * 1024,
  modelBytes: 5 * 1024 * 1024,
}

const root = process.cwd()
const paths = contentPaths(root)
const loaded = loadContent(root)
const findings: Finding[] = loaded.problems.map((p) => ({ level: 'error', where: p.file, message: p.message }))

// Content visible in the selected mode ('all' validates every file, including drafts).
const scope =
  mode === 'all'
    ? {
        entries: loaded.entries,
        glossary: loaded.glossary,
      }
    : bundleForMode(loaded, mode)

const ruleIssues: Issue[] = checkAll({
  entries: scope.entries,
  glossary: scope.glossary,
  models: loaded.models,
  taxonomy: loaded.taxonomy,
  animations: loaded.animations,
  assetExists: (asset) => assetExists(root, asset),
})
for (const issue of ruleIssues) {
  findings.push({
    level: issue.level,
    where: issue.target + (issue.path ? ` ${issue.path}` : ''),
    message: formatIssue(issue, lang),
  })
}

// --- Asset files ----------------------------------------------------------------------------
const add = (level: Finding['level'], where: string, message: string) => findings.push({ level, where, message })

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.') && name !== 'README.md')
    .map((name) => join(dir, name))
    .filter((file) => statSync(file).isFile())
}

/** Rejects SVG features that can run code or load remote content. */
function checkSvg(file: string, where: string) {
  const svg = readFileSync(file, 'utf8')
  const problems: string[] = []
  if (/<script[\s>]/i.test(svg)) problems.push('<script>')
  if (/<foreignObject[\s>]/i.test(svg)) problems.push('<foreignObject>')
  if (/\son[a-z]+\s*=/i.test(svg)) problems.push('event handler attribute')
  if (/(?:href|src)\s*=\s*["']\s*(?:https?:|data:|javascript:|\/\/)/i.test(svg)) problems.push('external or data reference')
  if (/@import|url\(\s*["']?\s*(?:https?:|\/\/)/i.test(svg)) problems.push('external stylesheet or url()')
  if (/<!ENTITY/i.test(svg)) problems.push('XML entity declaration')
  for (const problem of problems) add('error', where, `unsafe SVG: ${problem}`)
  if (!/viewBox\s*=/.test(svg)) add('warning', where, 'SVG has no viewBox')
}

function checkImage(file: string, where: string, maxBytes: number, expect?: { width: number; height: number }) {
  const bytes = statSync(file).size
  if (bytes > maxBytes) add('error', where, `file is ${Math.round(bytes / 1024)} KB (limit ${Math.round(maxBytes / 1024)} KB)`)
  const ext = extname(file).toLowerCase()
  if (ext === '.svg') {
    checkSvg(file, where)
    return
  }
  try {
    const size = imageSize(readFileSync(file))
    if (expect && (size.width !== expect.width || size.height !== expect.height)) {
      add('error', where, `image is ${size.width}×${size.height}, expected ${expect.width}×${expect.height}`)
    }
  } catch (error) {
    add('error', where, `unreadable image: ${(error as Error).message}`)
  }
}

const referenced = new Set<string>()
for (const entry of loaded.entries) {
  referenced.add(entry.thumbnail.src)
  if (entry.animation) referenced.add(`animations/${entry.animation.id}.json`)
}
for (const model of loaded.models) {
  if (model.kind === 'gltf') referenced.add(model.file)
}

for (const file of listFiles(join(paths.public, 'thumbnails'))) {
  const asset = relative(paths.public, file).split('\\').join('/')
  checkImage(file, asset, LIMITS.thumbnailBytes, extname(file) === '.svg' ? undefined : THUMBNAIL_SPEC)
  if (!referenced.has(asset)) add('warning', asset, 'thumbnail is not used by any entry')
}
for (const file of listFiles(join(paths.public, 'illustrations'))) {
  const asset = relative(paths.public, file).split('\\').join('/')
  checkImage(file, asset, LIMITS.illustrationBytes)
}
for (const file of listFiles(paths.animations)) {
  const asset = relative(paths.public, file).split('\\').join('/')
  if (statSync(file).size > LIMITS.animationBytes) add('error', asset, `animation exceeds ${LIMITS.animationBytes / 1024} KB`)
  if (!referenced.has(asset)) add('warning', asset, 'animation is not used by any entry')
}
for (const file of listFiles(join(paths.public, 'models'))) {
  const asset = relative(paths.public, file).split('\\').join('/')
  if (statSync(file).size > LIMITS.modelBytes) add('error', asset, `model exceeds ${LIMITS.modelBytes / 1024 / 1024} MB`)
  if (!referenced.has(asset)) add('warning', asset, 'model file is not used by any model definition')
}

// Animation and model licences must be in the allowlist.
const licenseIds = new Set(loaded.taxonomy.licenses.map((l) => l.id))
for (const file of listFiles(paths.animations)) {
  try {
    const data = JSON.parse(readFileSync(file, 'utf8')) as { license?: { license?: string } }
    const license = data.license?.license
    if (license && !licenseIds.has(license)) add('error', relative(root, file), `licence "${license}" is not in the allowlist`)
  } catch {
    // Parse errors are already reported by loadContent.
  }
}
for (const model of loaded.models) {
  if (!licenseIds.has(model.license.license)) add('error', `model:${model.id}`, `licence "${model.license.license}" is not in the allowlist`)
}

// --- Candidate index ------------------------------------------------------------------------
const entryIds = new Set(loaded.entries.map((e) => e.id))
const candidateIds = new Set<string>()
const eraIds = new Set(loaded.taxonomy.eras.map((e) => e.id))
const categoryIds = new Set(loaded.taxonomy.categories.map((c) => c.id))
for (const candidate of loaded.candidates.candidates) {
  const where = `candidate:${candidate.id}`
  if (candidateIds.has(candidate.id)) add('error', where, 'duplicate candidate id')
  candidateIds.add(candidate.id)
  for (const era of candidate.eras) if (!eraIds.has(era)) add('error', where, `unknown era ${era}`)
  for (const category of candidate.categories) if (!categoryIds.has(category)) add('error', where, `unknown category ${category}`)
  if (candidate.status === 'entry' && !entryIds.has(candidate.target ?? candidate.id)) {
    add('error', where, `status "entry" but entry ${candidate.target ?? candidate.id} does not exist`)
  }
  if (candidate.status !== 'entry' && entryIds.has(candidate.id)) {
    add('warning', where, 'an entry with this id exists; set status to "entry"')
  }
}
for (const candidate of loaded.candidates.candidates) {
  if (candidate.status === 'merged' && (!candidate.target || !candidateIds.has(candidate.target))) {
    add('error', `candidate:${candidate.id}`, 'merged candidates need a valid target')
  }
}

// --- Output ---------------------------------------------------------------------------------
if (strict) for (const finding of findings) finding.level = 'error'
const errors = findings.filter((f) => f.level === 'error')
const warnings = findings.filter((f) => f.level === 'warning')
const statusCounts = loaded.entries.reduce<Record<string, number>>((acc, e) => {
  acc[e.status] = (acc[e.status] ?? 0) + 1
  return acc
}, {})

const summary = [
  `mode=${mode}${strict ? ' (strict)' : ''}`,
  `entries=${loaded.entries.length} (${Object.entries(statusCounts).map(([k, v]) => `${k}:${v}`).join(', ') || 'none'})`,
  `in scope=${scope.entries.length}`,
  `glossary=${loaded.glossary.length}`,
  `candidates=${loaded.candidates.candidates.length}`,
  `animations=${loaded.animations.length}`,
].join(' · ')

for (const f of [...errors, ...warnings]) {
  const tag = f.level === 'error' ? '\u001b[31merror\u001b[0m' : '\u001b[33mwarn \u001b[0m'
  console.log(`${tag} ${f.where}: ${f.message}`)
}
console.log(`\n${summary}`)
console.log(`${errors.length} error(s), ${warnings.length} warning(s)`)

if (reportPath) {
  const row = (f: Finding) => `| ${f.level} | \`${f.where}\` | ${f.message.replace(/\|/g, '\\|')} |`
  const body = [
    '# Content validation report',
    '',
    summary,
    '',
    `**${errors.length} error(s), ${warnings.length} warning(s)**`,
    '',
    findings.length ? '| Level | Where | Message |\n| --- | --- | --- |\n' + [...errors, ...warnings].map(row).join('\n') : 'No findings.',
    '',
    '_Automated checks look at recorded fields only. They do not verify that a source supports a claim or that a licence is genuine — that is the reviewer’s job._',
    '',
  ].join('\n')
  writeFileSync(reportPath, body)
  console.log(`Report written to ${reportPath}`)
}

process.exit(errors.length > 0 ? 1 : 0)
