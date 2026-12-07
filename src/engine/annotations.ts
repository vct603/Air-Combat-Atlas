import { Quaternion, Vector3 } from 'three'
import type { Annotation } from '../schema/entry.ts'
import { getTrack, sampleTrack, type AnimationClip } from './animation.ts'

/** Annotation System core: which notes are visible at a time, and where they are anchored. */

export function activeAnnotations<T extends Pick<Annotation, 'start' | 'end'>>(
  annotations: readonly T[],
  t: number,
): T[] {
  return annotations.filter((a) => t >= a.start && t <= a.end)
}

const scratchQuat = new Quaternion()

/** Writes the anchor position at time `t` into `out`. Returns false if the anchor is invalid. */
export function resolveAnchor(
  anchor: Annotation['anchor'],
  clip: AnimationClip,
  t: number,
  out: Vector3,
): boolean {
  if (anchor.type === 'world') {
    out.set(...anchor.position)
    return true
  }
  const track = getTrack(clip, anchor.track)
  if (!track) return false
  sampleTrack(track, anchor.type === 'path' ? anchor.time : t, out, scratchQuat)
  return true
}
