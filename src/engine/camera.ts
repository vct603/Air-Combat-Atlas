import { Box3, Vector3 } from 'three'

/** Camera Controller core: framing presets computed from the scene contents. */

export const VIEW_PRESETS = ['default', 'top', 'side', 'front'] as const
export type ViewPreset = (typeof VIEW_PRESETS)[number]

export interface CameraFraming {
  position: [number, number, number]
  target: [number, number, number]
}

export interface FramingOptions {
  /** Vertical field of view in degrees. */
  fov?: number
  aspect?: number
  /** Multiplier on the fitted distance (1 = touching the frame edges). */
  margin?: number
  /** Extra world-space padding around every point, e.g. half the displayed model length. */
  padding?: number
}

/**
 * Direction from the target to the camera for each preset. Maneuvers are authored flying
 * towards -Z with +Y up, so "side" looks from the right (+X) and "front" from ahead (-Z).
 */
const DIRECTIONS: Record<ViewPreset, Vector3> = {
  default: new Vector3(1, 0.55, 0.9).normalize(),
  top: new Vector3(0, 1, 0.001).normalize(),
  side: new Vector3(1, 0.04, 0).normalize(),
  front: new Vector3(0, 0.08, -1).normalize(),
}

export function viewDirection(preset: ViewPreset): Vector3 {
  return DIRECTIONS[preset].clone()
}

/**
 * Fits a perspective camera looking along a preset direction so that every point is inside
 * the view, centring the projected extent. Tighter than bounding-sphere framing, so paths of
 * any shape fill thumbnails and the viewer consistently.
 */
export function framePoints(points: readonly Vector3[], preset: ViewPreset, options: FramingOptions = {}): CameraFraming {
  const { fov = 40, aspect = 16 / 9, margin = 1.08, padding = 0 } = options
  if (points.length === 0) return framePoints([new Vector3(-10, 0, -10), new Vector3(10, 10, 10)], preset, options)

  const back = DIRECTIONS[preset]
  const forward = back.clone().negate()
  const worldUp = Math.abs(forward.y) > 0.99 ? new Vector3(0, 0, -1) : new Vector3(0, 1, 0)
  const right = new Vector3().crossVectors(forward, worldUp).normalize()
  const up = new Vector3().crossVectors(right, forward).normalize()

  const center = new Box3().setFromPoints(points as Vector3[]).getCenter(new Vector3())
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  const offset = new Vector3()
  for (const point of points) {
    offset.subVectors(point, center)
    const x = offset.dot(right)
    const y = offset.dot(up)
    minX = Math.min(minX, x - padding)
    maxX = Math.max(maxX, x + padding)
    minY = Math.min(minY, y - padding)
    maxY = Math.max(maxY, y + padding)
  }
  const target = center.clone().addScaledVector(right, (minX + maxX) / 2).addScaledVector(up, (minY + maxY) / 2)

  const tanV = Math.tan((fov * Math.PI) / 360)
  const tanH = tanV * aspect
  let distance = 1
  for (const point of points) {
    offset.subVectors(point, target)
    const x = Math.abs(offset.dot(right)) + padding
    const y = Math.abs(offset.dot(up)) + padding
    const depth = offset.dot(forward) - padding
    distance = Math.max(distance, x / tanH - depth, y / tanV - depth)
  }
  distance *= margin

  const position = target.clone().addScaledVector(back, distance)
  return {
    position: [position.x, position.y, position.z],
    target: [target.x, target.y, target.z],
  }
}

/** Frames the eight corners of a box (used when no path points are available). */
export function frameBounds(bounds: Box3, preset: ViewPreset, options: FramingOptions = {}): CameraFraming {
  if (bounds.isEmpty()) return framePoints([], preset, options)
  const { min, max } = bounds
  const corners = [
    new Vector3(min.x, min.y, min.z),
    new Vector3(min.x, min.y, max.z),
    new Vector3(min.x, max.y, min.z),
    new Vector3(min.x, max.y, max.z),
    new Vector3(max.x, min.y, min.z),
    new Vector3(max.x, min.y, max.z),
    new Vector3(max.x, max.y, min.z),
    new Vector3(max.x, max.y, max.z),
  ]
  return framePoints(corners, preset, options)
}
