import { Quaternion, Vector3 } from 'three'
import { findSegment, type ClipTrack } from './animation.ts'

/** Trajectory Renderer core: path geometry derived from a track's keyframes. */

/** Flat xyz array of the full path, ready for a line geometry. */
export function trajectoryPoints(track: ClipTrack): number[] {
  return Array.from(track.positions)
}

/**
 * Number of line segments to draw so the highlighted path ends at time `t`.
 * A path with N points has N - 1 segments.
 */
export function drawnSegmentsAt(track: ClipTrack, t: number): number {
  const count = track.times.length
  if (count < 2 || t <= (track.times[0] ?? 0)) return 0
  return Math.min(count - 1, findSegment(track.times, t) + 1)
}

export function cumulativeLengths(track: ClipTrack): Float64Array {
  const { positions } = track
  const count = positions.length / 3
  const lengths = new Float64Array(count)
  for (let i = 1; i < count; i++) {
    const dx = (positions[i * 3] ?? 0) - (positions[i * 3 - 3] ?? 0)
    const dy = (positions[i * 3 + 1] ?? 0) - (positions[i * 3 - 2] ?? 0)
    const dz = (positions[i * 3 + 2] ?? 0) - (positions[i * 3 - 1] ?? 0)
    lengths[i] = (lengths[i - 1] ?? 0) + Math.hypot(dx, dy, dz)
  }
  return lengths
}

export interface DirectionMarker {
  position: Vector3
  /** Rotates +Y (the default cone axis) onto the direction of travel. */
  quaternion: Quaternion
}

const UP = new Vector3(0, 1, 0)

/** Evenly spaced (by arc length) arrows pointing along the direction of travel. */
export function directionMarkers(track: ClipTrack, count: number): DirectionMarker[] {
  const lengths = cumulativeLengths(track)
  const total = lengths[lengths.length - 1] ?? 0
  if (total <= 0 || count <= 0) return []
  const markers: DirectionMarker[] = []
  const { positions } = track
  let segment = 0
  for (let k = 0; k < count; k++) {
    const target = ((k + 0.5) / count) * total
    while (segment < lengths.length - 2 && (lengths[segment + 1] ?? 0) < target) segment++
    const l0 = lengths[segment] ?? 0
    const l1 = lengths[segment + 1] ?? l0
    const alpha = l1 > l0 ? (target - l0) / (l1 - l0) : 0
    const a = new Vector3().fromArray(positions, segment * 3)
    const b = new Vector3().fromArray(positions, segment * 3 + 3)
    const direction = b.clone().sub(a)
    if (direction.lengthSq() < 1e-12) continue
    markers.push({
      position: a.clone().lerp(b, alpha),
      quaternion: new Quaternion().setFromUnitVectors(UP, direction.normalize()),
    })
  }
  return markers
}
