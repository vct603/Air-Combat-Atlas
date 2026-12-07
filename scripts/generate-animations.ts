/**
 * Generates schematic animation resources from recipes.
 *
 *   npm run generate:animations                 # all recipes
 *   npm run generate:animations -- loop split-s # selected recipes
 *   npm run generate:animations -- --check      # fail if generated files are out of date
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import { z } from 'zod'
import { animationDataSchema, type AnimationData } from '../src/schema/animation.ts'
import { buildAnimation, type Recipe } from './lib/kinematics.ts'

const root = process.cwd()
const recipeDir = join(root, 'scripts/animation-recipes')
const outDir = join(root, 'public/animations')

const vec3 = z.tuple([z.number(), z.number(), z.number()])

const segmentSchema = z
  .strictObject({
    duration: z.number().positive(),
    speed: z.number().min(0).optional(),
    speedTo: z.number().min(0).optional(),
    roll: z.number().optional(),
    pitch: z.number().optional(),
    yaw: z.number().optional(),
    turn: z.number().optional(),
    ease: z.enum(['linear', 'smooth']).optional(),
    velocity: z.enum(['follow', 'hold', 'keep', 'blend', 'world']).optional(),
    direction: vec3.optional(),
    toAttitude: z
      .strictObject({ heading: z.number().optional(), pitch: z.number().optional(), roll: z.number().optional() })
      .optional(),
  })
  .refine((s) => (s.velocity === 'world') === (s.direction !== undefined), {
    message: '"direction" is required with velocity "world" and only allowed with it',
  })
  .refine((s) => !s.toAttitude || (s.roll === undefined && s.pitch === undefined && s.yaw === undefined && s.turn === undefined), {
    message: '"toAttitude" cannot be combined with roll, pitch, yaw or turn',
  })

const recipeSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  fps: z.number().int().min(10).max(120).optional(),
  groundClearance: z.number().optional(),
  license: z.strictObject({ license: z.string(), author: z.string() }).optional(),
  tracks: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        label: z.strictObject({ 'zh-TW': z.string(), en: z.string() }).optional(),
        start: z
          .strictObject({
            position: vec3.optional(),
            heading: z.number().optional(),
            pitch: z.number().optional(),
            roll: z.number().optional(),
          })
          .optional(),
        segments: z.array(segmentSchema).min(1).optional(),
        relative: z
          .strictObject({
            to: z.string(),
            offsets: z.array(z.tuple([z.number().min(0), z.number(), z.number(), z.number()])).min(2),
          })
          .optional(),
      })
      .refine((t) => Boolean(t.segments) !== Boolean(t.relative), { message: 'a track needs either "segments" or "relative"' }),
    )
    .min(1),
})

/** Pretty JSON with one keyframe per line: readable diffs, reasonable size. */
export function serializeAnimation(data: AnimationData): string {
  const { tracks, ...rest } = data
  const head = JSON.stringify(rest, null, 2).slice(0, -2)
  const trackText = tracks
    .map((track) => {
      const { keyframes, ...meta } = track
      const metaText = JSON.stringify(meta, null, 2).slice(2, -2).replace(/^/gm, '    ')
      const frames = keyframes.map((k) => `        ${JSON.stringify(k)}`).join(',\n')
      return `    {\n${metaText},\n      "keyframes": [\n${frames}\n      ]\n    }`
    })
    .join(',\n')
  return `${head},\n  "tracks": [\n${trackText}\n  ]\n}\n`
}

function main() {
  const args = process.argv.slice(2)
  const check = args.includes('--check')
  const only = new Set(args.filter((a) => !a.startsWith('--')))
  const files = readdirSync(recipeDir)
    .filter((f) => f.endsWith('.json'))
    .filter((f) => only.size === 0 || only.has(basename(f, '.json')))
    .sort()

  if (files.length === 0) {
    console.error('No matching recipes found.')
    process.exit(1)
  }
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true })

  let stale = 0
  for (const file of files) {
    const recipePath = join(recipeDir, file)
    const recipe = recipeSchema.parse(JSON.parse(readFileSync(recipePath, 'utf8'))) as Recipe
    if (recipe.id !== basename(file, '.json')) throw new Error(`${file}: id must match the file name`)
    const data = animationDataSchema.parse(buildAnimation(recipe, relative(root, recipePath)))
    const text = serializeAnimation(data)
    const target = join(outDir, `${recipe.id}.json`)
    if (check) {
      const current = existsSync(target) ? readFileSync(target, 'utf8') : ''
      if (current !== text) {
        stale++
        console.error(`✗ ${relative(root, target)} is out of date with ${file}`)
      }
    } else {
      writeFileSync(target, text)
      const frames = data.tracks.reduce((n, t) => n + t.keyframes.length, 0)
      console.info(`✓ ${relative(root, target)}  ${data.duration}s, ${data.tracks.length} track(s), ${frames} keyframes`)
    }
  }
  if (check) {
    if (stale > 0) {
      console.error(`\n${stale} animation file(s) are stale. Run "npm run generate:animations".`)
      process.exit(1)
    }
    console.info(`✓ ${files.length} animation file(s) match their recipes.`)
  }
}

main()
