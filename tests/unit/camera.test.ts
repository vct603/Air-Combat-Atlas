import { PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { framePoints, VIEW_PRESETS } from '../../src/engine/camera.ts'

function projectAll(points: Vector3[], framing: ReturnType<typeof framePoints>, fov: number, aspect: number) {
  const camera = new PerspectiveCamera(fov, aspect, 0.1, 100_000)
  camera.position.set(...framing.position)
  camera.lookAt(...framing.target)
  camera.updateMatrixWorld()
  return points.map((p) => p.clone().project(camera))
}

describe('framePoints', () => {
  const points = [
    new Vector3(0, 10, 0),
    new Vector3(0, 10, -400),
    new Vector3(0, 210, -200),
    new Vector3(30, 110, -300),
    new Vector3(-30, 110, -100),
  ]

  it.each(VIEW_PRESETS)('keeps every point inside the view (%s)', (preset) => {
    for (const aspect of [4 / 3, 16 / 9, 0.6]) {
      const framing = framePoints(points, preset, { fov: 40, aspect, margin: 1.05 })
      for (const p of projectAll(points, framing, 40, aspect)) {
        expect(Math.abs(p.x)).toBeLessThanOrEqual(1)
        expect(Math.abs(p.y)).toBeLessThanOrEqual(1)
        expect(p.z).toBeLessThan(1)
      }
    }
  })

  it('fills most of the frame (tight framing)', () => {
    const framing = framePoints(points, 'side', { fov: 40, aspect: 4 / 3, margin: 1 })
    const projected = projectAll(points, framing, 40, 4 / 3)
    const maxExtent = Math.max(...projected.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y))))
    expect(maxExtent).toBeGreaterThan(0.9)
  })

  it('handles an empty point set', () => {
    expect(() => framePoints([], 'default')).not.toThrow()
  })
})
