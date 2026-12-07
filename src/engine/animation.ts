import { Box3, Quaternion, Vector3 } from 'three'
import type { AnimationData } from '../schema/animation.ts'
import type { LocalizedText } from '../schema/common.ts'

/**
 * Animation Controller core: turns a pre-defined animation resource into typed arrays and
 * samples poses at any absolute time (linear position, spherical-linear attitude).
 */

export interface ClipTrack {
  id: string
  label?: LocalizedText
  /** Keyframe times in seconds, strictly increasing. */
  times: Float64Array
  /** xyz per keyframe. */
  positions: Float32Array
  /** xyzw per keyframe, normalised and hemisphere-aligned for shortest-path slerp. */
  quaternions: Float32Array
}

export interface AnimationClip {
  id: string
  duration: number
  fps: number
  tracks: ClipTrack[]
  bounds: Box3
  /** Subsampled path points of every track, used for camera framing. */
  framingPoints: Vector3[]
}

const MAX_FRAMING_POINTS = 600

export function createClip(data: AnimationData): AnimationClip {
  const bounds = new Box3()
  const point = new Vector3()
  const tracks = data.tracks.map((track): ClipTrack => {
    const count = track.keyframes.length
    const times = new Float64Array(count)
    const positions = new Float32Array(count * 3)
    const quaternions = new Float32Array(count * 4)
    let prev: [number, number, number, number] | undefined

    track.keyframes.forEach(([t, x, y, z, qx, qy, qz, qw], i) => {
      if (i > 0 && t <= (times[i - 1] ?? 0)) {
        throw new Error(`Animation "${data.id}" track "${track.id}": keyframe times must increase`)
      }
      times[i] = t
      positions.set([x, y, z], i * 3)
      bounds.expandByPoint(point.set(x, y, z))

      const length = Math.hypot(qx, qy, qz, qw) || 1
      let q: [number, number, number, number] = [qx / length, qy / length, qz / length, qw / length]
      if (prev && prev[0] * q[0] + prev[1] * q[1] + prev[2] * q[2] + prev[3] * q[3] < 0) {
        q = [-q[0], -q[1], -q[2], -q[3]]
      }
      quaternions.set(q, i * 4)
      prev = q
    })

    return track.label
      ? { id: track.id, label: track.label, times, positions, quaternions }
      : { id: track.id, times, positions, quaternions }
  })

  const total = tracks.reduce((sum, track) => sum + track.times.length, 0)
  const stride = Math.max(1, Math.ceil(total / MAX_FRAMING_POINTS))
  const framingPoints: Vector3[] = []
  for (const track of tracks) {
    const count = track.times.length
    for (let i = 0; i < count; i += stride) {
      framingPoints.push(new Vector3(track.positions[i * 3], track.positions[i * 3 + 1], track.positions[i * 3 + 2]))
    }
    const last = (count - 1) * 3
    framingPoints.push(new Vector3(track.positions[last], track.positions[last + 1], track.positions[last + 2]))
  }

  return { id: data.id, duration: data.duration, fps: data.fps, tracks, bounds, framingPoints }
}

/** Index i of the keyframe with times[i] <= t < times[i + 1] (clamped to valid segments). */
export function findSegment(times: Float64Array, t: number): number {
  const last = times.length - 2
  if (last < 0 || t <= (times[0] ?? 0)) return 0
  if (t >= (times[last + 1] ?? 0)) return last
  let lo = 0
  let hi = last
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if ((times[mid] ?? 0) <= t) lo = mid
    else hi = mid - 1
  }
  return lo
}

const scratch = [0, 0, 0, 0]

/** Writes the pose of `track` at absolute time `t` into the output objects. */
export function sampleTrack(track: ClipTrack, t: number, position: Vector3, quaternion: Quaternion) {
  const { times, positions, quaternions } = track
  const i = findSegment(times, t)
  const t0 = times[i] ?? 0
  const t1 = times[i + 1] ?? t0
  const alpha = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 0

  const a = i * 3
  const b = a + 3
  position.set(
    (positions[a] ?? 0) + ((positions[b] ?? 0) - (positions[a] ?? 0)) * alpha,
    (positions[a + 1] ?? 0) + ((positions[b + 1] ?? 0) - (positions[a + 1] ?? 0)) * alpha,
    (positions[a + 2] ?? 0) + ((positions[b + 2] ?? 0) - (positions[a + 2] ?? 0)) * alpha,
  )
  // slerpFlat accepts any array-like at runtime; the typings only list number[].
  const flat = quaternions as unknown as number[]
  Quaternion.slerpFlat(scratch, 0, flat, i * 4, flat, (i + 1) * 4, alpha)
  quaternion.fromArray(scratch)
}

/** Share of the scene's largest dimension taken by the display model (schematic, not to scale). */
export const MODEL_SCENE_FRACTION = 0.09

/**
 * Display scale for models, arrows and labels. Real aircraft would be invisible next to a
 * several-hundred-metre path, so models are enlarged uniformly — but never so much that two
 * aircraft would overlap at their closest approach anywhere in the clip.
 */
export function displayScale(clip: AnimationClip, modelLength: number): number {
  const size = clip.bounds.getSize(new Vector3())
  let scale = (Math.max(size.x, size.y, size.z) * MODEL_SCENE_FRACTION) / modelLength
  for (let a = 0; a < clip.tracks.length; a++) {
    for (let b = a + 1; b < clip.tracks.length; b++) {
      scale = Math.min(scale, (closestApproach(clip.tracks[a]!, clip.tracks[b]!) * 0.75) / modelLength)
    }
  }
  return Math.max(1, scale)
}

/** Smallest distance between two tracks sampled at shared keyframe indices (≤ ~300 samples). */
function closestApproach(a: ClipTrack, b: ClipTrack): number {
  const count = Math.min(a.times.length, b.times.length)
  const stride = Math.max(1, Math.floor(count / 300))
  let min = Infinity
  for (let i = 0; i < count; i += stride) {
    const j = i * 3
    min = Math.min(min, Math.hypot(a.positions[j]! - b.positions[j]!, a.positions[j + 1]! - b.positions[j + 1]!, a.positions[j + 2]! - b.positions[j + 2]!))
  }
  return min
}

export function getTrack(clip: AnimationClip, id: string): ClipTrack | undefined {
  return clip.tracks.find((t) => t.id === id)
}
