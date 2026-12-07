import { Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { createClip, displayScale, findSegment, sampleTrack } from '../../src/engine/animation.ts'
import { animationDataSchema, type AnimationData } from '../../src/schema/animation.ts'
import { MODEL_LENGTH } from '../../src/engine/aircraft.ts'

const animationFiles = import.meta.glob('../../public/animations/*.json', { eager: true, import: 'default' })

function data(keyframes: AnimationData['tracks'][number]['keyframes'], extraTracks: AnimationData['tracks'] = []): AnimationData {
  return animationDataSchema.parse({
    schemaVersion: 1,
    id: 'test',
    duration: keyframes[keyframes.length - 1]?.[0] ?? 1,
    fps: 30,
    source: { generator: 'test' },
    license: { license: 'MIT', author: 'test' },
    tracks: [{ id: 'main', keyframes }, ...extraTracks],
  })
}

describe('createClip / sampleTrack', () => {
  const half = Math.SQRT1_2
  // 90° yaw over one second while moving 10 units along -Z.
  const clip = createClip(
    data([
      [0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, -10, 0, half, 0, half],
    ]),
  )
  const track = clip.tracks[0]!

  it('interpolates position linearly and attitude spherically', () => {
    const position = new Vector3()
    const quaternion = new Quaternion()
    sampleTrack(track, 0.5, position, quaternion)
    expect(position.z).toBeCloseTo(-5)
    const expected = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 4)
    // Attitudes are stored as Float32, so allow ~0.06° of rounding.
    expect(quaternion.angleTo(expected)).toBeLessThan(1e-3)
  })

  it('is a pure function of absolute time (no drift)', () => {
    const a = new Vector3()
    const b = new Vector3()
    const q = new Quaternion()
    sampleTrack(track, 0.731, a, q)
    for (let t = 0; t <= 1; t += 0.013) sampleTrack(track, t, b, q)
    sampleTrack(track, 0.731, b, q)
    expect(b.equals(a)).toBe(true)
  })

  it('clamps outside the clip', () => {
    const position = new Vector3()
    const quaternion = new Quaternion()
    sampleTrack(track, -3, position, quaternion)
    expect(position.z).toBe(0)
    sampleTrack(track, 99, position, quaternion)
    expect(position.z).toBeCloseTo(-10)
  })

  it('aligns quaternion hemispheres so slerp takes the short path', () => {
    const flipped = createClip(
      data([
        [0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, -10, 0, 0, 0, -1],
      ]),
    )
    const q = new Quaternion()
    sampleTrack(flipped.tracks[0]!, 0.5, new Vector3(), q)
    expect(Math.abs(q.w)).toBeCloseTo(1)
  })

  it('rejects non-increasing keyframe times', () => {
    const valid = data([
      [0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, -1, 0, 0, 0, 1],
    ])
    const broken: AnimationData = {
      ...valid,
      tracks: [{ id: 'main', keyframes: [[0, 0, 0, 0, 0, 0, 0, 1], [1, 0, 0, -1, 0, 0, 0, 1], [1, 0, 0, -2, 0, 0, 0, 1]] }],
    }
    expect(() => createClip(broken)).toThrow(/increase/)
  })

  it('finds keyframe segments by binary search', () => {
    const times = new Float64Array([0, 0.5, 1, 2])
    expect(findSegment(times, -1)).toBe(0)
    expect(findSegment(times, 0.7)).toBe(1)
    expect(findSegment(times, 1)).toBe(2)
    expect(findSegment(times, 5)).toBe(2)
  })
})

describe('displayScale', () => {
  it('enlarges models on large paths but keeps formation members apart', () => {
    const single = createClip(
      data([
        [0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, -600, 0, 0, 0, 1],
      ]),
    )
    expect(displayScale(single, MODEL_LENGTH)).toBeGreaterThan(5)

    const wingman = {
      id: 'two',
      keyframes: [
        [0, 12, 0, 0, 0, 0, 0, 1],
        [1, 12, 0, -600, 0, 0, 0, 1],
      ] as AnimationData['tracks'][number]['keyframes'],
    }
    const formation = createClip(
      data(
        [
          [0, 0, 0, 0, 0, 0, 0, 1],
          [1, 0, 0, -600, 0, 0, 0, 1],
        ],
        [wingman],
      ),
    )
    expect(displayScale(formation, MODEL_LENGTH) * MODEL_LENGTH).toBeLessThanOrEqual(12)
  })
})

describe('bundled animation resources', () => {
  const entries = Object.entries(animationFiles)

  it('exist', () => {
    expect(entries.length).toBeGreaterThan(0)
  })

  it.each(entries)('%s is valid, unit-length and continuous', (_file, raw) => {
    const parsed = animationDataSchema.parse(raw)
    const clip = createClip(parsed)
    expect(clip.duration).toBeGreaterThan(0)
    for (const track of clip.tracks) {
      expect(track.times[0]).toBe(0)
      expect(track.times[track.times.length - 1]).toBeCloseTo(parsed.duration, 3)
      for (let i = 0; i < track.times.length; i++) {
        const q = track.quaternions
        expect(Math.hypot(q[i * 4]!, q[i * 4 + 1]!, q[i * 4 + 2]!, q[i * 4 + 3]!)).toBeCloseTo(1, 4)
        if (i > 0) {
          // No teleporting: consecutive keyframes stay close together.
          const p = track.positions
          const step = Math.hypot(p[i * 3]! - p[i * 3 - 3]!, p[i * 3 + 1]! - p[i * 3 - 2]!, p[i * 3 + 2]! - p[i * 3 - 1]!)
          expect(step).toBeLessThan(20)
        }
      }
      // The display scene keeps every aircraft above the ground plane.
      const ys = Array.from({ length: track.times.length }, (_, i) => track.positions[i * 3 + 1]!)
      expect(Math.min(...ys)).toBeGreaterThanOrEqual(0)
    }
  })
})
