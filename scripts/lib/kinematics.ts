import { Quaternion, Vector3 } from 'three'
import type { AnimationData, Keyframe } from '../../src/schema/animation.ts'

/**
 * Authoring tool for schematic maneuver animations.
 *
 * A recipe describes a maneuver as timed segments of body rotation rates and speed. The
 * generator integrates that description into keyframes once, offline; the website only
 * interpolates the resulting keyframes. This is kinematic illustration — it does not model
 * aerodynamics, performance limits or any real aircraft.
 *
 * Body frame: nose -Z, canopy +Y, right wing +X. Angles in degrees, positive values mean
 * roll right, pitch up, yaw right, and (for `turn`) heading change to the right about the
 * world vertical.
 */

export interface RecipeSegment {
  duration: number
  /** Speed (units/s) at the start of the segment. Defaults to the previous speed. */
  speed?: number
  /** Speed at the end of the segment (linear change). Defaults to the start speed. */
  speedTo?: number
  roll?: number
  pitch?: number
  yaw?: number
  /** Heading change about the world vertical axis, e.g. a coordinated level turn. */
  turn?: number
  /** `smooth` ramps rotation rates in and out while keeping the same total angle. */
  ease?: 'linear' | 'smooth'
  /**
   * Direction of motion during the segment:
   * - `follow` (default): along the nose.
   * - `hold`: the nose direction at the start of the segment (post-stall effects).
   * - `keep`: whatever direction the previous segment ended with (slips, mushing, slides).
   * - `blend`: from the previous direction back to the nose over the segment (recoveries).
   * - `world`: the fixed world `direction` (tailslides, spins, crabbed approaches).
   * `hold` and `keep` directions turn together with `turn`.
   */
  velocity?: 'follow' | 'hold' | 'keep' | 'blend' | 'world'
  /** World direction of motion for `velocity: 'world'` (normalised automatically). */
  direction?: [number, number, number]
  /**
   * Rotates the aircraft from its attitude at the segment start to this attitude (same
   * convention as `start`). Cannot be combined with roll, pitch, yaw or turn.
   */
  toAttitude?: { heading?: number; pitch?: number; roll?: number }
}

export interface RecipeTrack {
  id: string
  label?: { 'zh-TW': string; en: string }
  start?: { position?: [number, number, number]; heading?: number; pitch?: number; roll?: number }
  segments: RecipeSegment[]
}

export interface Recipe {
  id: string
  fps?: number
  /** Re-centre the maneuver horizontally and lift it so its lowest point is at this height. */
  groundClearance?: number
  tracks: RecipeTrack[]
  license?: { license: string; author: string }
}

const SUBSTEPS_PER_FRAME = 8
const DEG = Math.PI / 180
const AXIS_X = new Vector3(1, 0, 0)
const AXIS_Y = new Vector3(0, 1, 0)
const AXIS_Z = new Vector3(0, 0, 1)

interface Sample {
  t: number
  p: Vector3
  q: Quaternion
}

export function initialAttitude(start: RecipeTrack['start'] = {}): Quaternion {
  const heading = new Quaternion().setFromAxisAngle(AXIS_Y, -(start.heading ?? 0) * DEG)
  const pitch = new Quaternion().setFromAxisAngle(AXIS_X, (start.pitch ?? 0) * DEG)
  const roll = new Quaternion().setFromAxisAngle(AXIS_Z, -(start.roll ?? 0) * DEG)
  return heading.multiply(pitch).multiply(roll)
}

function rateProfile(ease: RecipeSegment['ease'], s: number): number {
  return ease === 'smooth' ? 1 - Math.cos(2 * Math.PI * s) : 1
}

/** Fraction of the segment's total rotation completed at s (integral of rateProfile). */
function progress(ease: RecipeSegment['ease'], s: number): number {
  return ease === 'smooth' ? s - Math.sin(2 * Math.PI * s) / (2 * Math.PI) : s
}

/** Integrates one track into dense samples (SUBSTEPS_PER_FRAME per output frame). */
export function simulateTrack(track: RecipeTrack, fps: number): Sample[] {
  const position = new Vector3(...(track.start?.position ?? [0, 0, 0]))
  const attitude = initialAttitude(track.start)
  const forward = () => new Vector3(0, 0, -1).applyQuaternion(attitude)
  let velocityDir = forward()
  let speed = track.segments[0]?.speed ?? 30
  let time = 0
  const samples: Sample[] = [{ t: 0, p: position.clone(), q: attitude.clone() }]
  const step = new Quaternion()

  for (const segment of track.segments) {
    if (!(segment.duration > 0)) throw new Error(`Track "${track.id}": segment duration must be positive`)
    const startSpeed = segment.speed ?? speed
    const endSpeed = segment.speedTo ?? startSpeed
    const steps = Math.max(1, Math.round(segment.duration * fps * SUBSTEPS_PER_FRAME))
    const dt = segment.duration / steps
    const mode = segment.velocity ?? 'follow'
    if (mode === 'hold') velocityDir = forward()
    const blendFrom = velocityDir.clone()
    const worldDir = mode === 'world' ? new Vector3(...(segment.direction ?? [0, 0, -1])).normalize() : undefined
    const fromAttitude = attitude.clone()
    const target = segment.toAttitude ? initialAttitude(segment.toAttitude) : undefined
    if (target && fromAttitude.dot(target) < 0) target.set(-target.x, -target.y, -target.z, -target.w)
    const turnsVelocity = mode === 'hold' || mode === 'keep'

    for (let i = 0; i < steps; i++) {
      const s = (i + 0.5) / steps
      const k = (rateProfile(segment.ease, s) * dt) / segment.duration
      if (target) {
        attitude.copy(fromAttitude).slerp(target, progress(segment.ease, (i + 1) / steps))
      }
      // Body-frame rotations (post-multiplied).
      if (segment.pitch) attitude.multiply(step.setFromAxisAngle(AXIS_X, segment.pitch * DEG * k))
      if (segment.roll) attitude.multiply(step.setFromAxisAngle(AXIS_Z, -segment.roll * DEG * k))
      if (segment.yaw) attitude.multiply(step.setFromAxisAngle(AXIS_Y, -segment.yaw * DEG * k))
      // World-frame heading change (pre-multiplied).
      if (segment.turn) {
        const turn = step.setFromAxisAngle(AXIS_Y, -segment.turn * DEG * k)
        attitude.premultiply(turn)
        if (turnsVelocity) velocityDir.applyQuaternion(turn)
      }
      attitude.normalize()

      if (mode === 'follow') velocityDir = forward()
      else if (mode === 'blend') velocityDir = blendFrom.clone().lerp(forward(), progress(segment.ease, s)).normalize()
      else if (worldDir) velocityDir = worldDir.clone()

      const v = startSpeed + (endSpeed - startSpeed) * s
      position.addScaledVector(velocityDir, v * dt)
      time += dt
      samples.push({ t: time, p: position.clone(), q: attitude.clone() })
    }
    speed = endSpeed
  }
  return samples
}

function round(value: number, digits: number) {
  const f = 10 ** digits
  return Math.round(value * f) / f || 0
}

/** Resamples dense samples at exact frame times; holds the last pose up to `duration`. */
function resample(samples: Sample[], fps: number, duration: number): Keyframe[] {
  const frames = Math.round(duration * fps)
  const keyframes: Keyframe[] = []
  const p = new Vector3()
  const q = new Quaternion()
  let j = 0
  let prev: Quaternion | undefined
  for (let f = 0; f <= frames; f++) {
    const t = Math.min(duration, f / fps)
    while (j < samples.length - 2 && (samples[j + 1]?.t ?? 0) <= t) j++
    const a = samples[j]
    const b = samples[j + 1] ?? a
    if (!a || !b) break
    const alpha = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0
    p.copy(a.p).lerp(b.p, alpha)
    q.copy(a.q).slerp(b.q, alpha)
    if (prev && prev.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w)
    prev = q.clone()
    keyframes.push([
      round(t, 4),
      round(p.x, 3),
      round(p.y, 3),
      round(p.z, 3),
      round(q.x, 5),
      round(q.y, 5),
      round(q.z, 5),
      round(q.w, 5),
    ])
  }
  return keyframes
}

export function buildAnimation(recipe: Recipe, recipePath?: string): AnimationData {
  const fps = recipe.fps ?? 30
  const simulated = recipe.tracks.map((track) => ({ track, samples: simulateTrack(track, fps) }))
  const duration = Math.max(...simulated.map(({ samples }) => samples[samples.length - 1]?.t ?? 0))

  if (recipe.groundClearance !== undefined) {
    const min = new Vector3(Infinity, Infinity, Infinity)
    const max = new Vector3(-Infinity, -Infinity, -Infinity)
    for (const { samples } of simulated) {
      for (const s of samples) {
        min.min(s.p)
        max.max(s.p)
      }
    }
    const offset = new Vector3(-(min.x + max.x) / 2, recipe.groundClearance - min.y, -(min.z + max.z) / 2)
    for (const { samples } of simulated) for (const s of samples) s.p.add(offset)
  }

  return {
    schemaVersion: 1,
    id: recipe.id,
    fps,
    duration: round(duration, 4),
    tracks: simulated.map(({ track, samples }) => ({
      id: track.id,
      ...(track.label ? { label: track.label } : {}),
      keyframes: resample(samples, fps, round(duration, 4)),
    })),
    source: {
      generator: 'scripts/generate-animations.ts',
      ...(recipePath ? { recipe: recipePath } : {}),
    },
    license: recipe.license ?? { license: 'CC-BY-4.0', author: 'Air Combat Atlas contributors' },
  }
}
