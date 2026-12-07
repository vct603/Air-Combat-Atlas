import { describe, expect, it, vi } from 'vitest'
import { MAX_FRAME_DELTA, PLAYBACK_SPEEDS, Timeline } from '../../src/engine/timeline.ts'

describe('Timeline', () => {
  it('advances by real time multiplied by the playback speed', () => {
    const timeline = new Timeline({ duration: 10, playing: true })
    timeline.setSpeed(0.5)
    timeline.advance(0.05)
    expect(timeline.time).toBeCloseTo(0.025)
    timeline.setSpeed(2)
    timeline.advance(0.05)
    expect(timeline.time).toBeCloseTo(0.125)
  })

  it('caps long frame gaps so a background tab does not jump ahead', () => {
    const timeline = new Timeline({ duration: 10, playing: true })
    timeline.advance(5)
    expect(timeline.time).toBeCloseTo(MAX_FRAME_DELTA)
  })

  it('loops, or stops at the end when looping is off', () => {
    const looping = new Timeline({ duration: 1, playing: true, loop: true })
    looping.seek(0.98)
    looping.advance(0.05)
    expect(looping.time).toBeCloseTo(0.03)
    expect(looping.playing).toBe(true)

    const once = new Timeline({ duration: 1, playing: true, loop: false })
    once.seek(0.98)
    once.advance(0.05)
    expect(once.time).toBe(1)
    expect(once.playing).toBe(false)
    once.play()
    expect(once.time).toBe(0)
  })

  it('does not move while paused', () => {
    const timeline = new Timeline({ duration: 5 })
    expect(timeline.advance(0.05)).toBe(false)
    expect(timeline.time).toBe(0)
  })

  it('steps whole frames, pauses and clamps to the clip', () => {
    const timeline = new Timeline({ duration: 2, fps: 30, playing: true })
    timeline.stepFrames(3)
    expect(timeline.playing).toBe(false)
    expect(timeline.frame).toBe(3)
    expect(timeline.time).toBeCloseTo(0.1)
    timeline.stepFrames(-10)
    expect(timeline.time).toBe(0)
    timeline.stepFrames(1000)
    expect(timeline.time).toBe(2)
  })

  it('seek clamps and ignores invalid values', () => {
    const timeline = new Timeline({ duration: 4 })
    timeline.seek(9)
    expect(timeline.time).toBe(4)
    timeline.seek(Number.NaN)
    expect(timeline.time).toBe(0)
  })

  it('accepts only the supported playback speeds', () => {
    const timeline = new Timeline({ duration: 1 })
    for (const speed of PLAYBACK_SPEEDS) expect(() => timeline.setSpeed(speed)).not.toThrow()
    expect(() => timeline.setSpeed(3)).toThrow()
    expect(PLAYBACK_SPEEDS).toEqual([0.25, 0.5, 1, 1.5, 2])
  })

  it('notifies subscribers only on real changes', () => {
    const timeline = new Timeline({ duration: 1 })
    const listener = vi.fn()
    const unsubscribe = timeline.subscribe(listener)
    timeline.pause()
    expect(listener).not.toHaveBeenCalled()
    timeline.play()
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
    timeline.pause()
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('replay restarts from zero and plays', () => {
    const timeline = new Timeline({ duration: 3 })
    timeline.seek(2)
    timeline.replay()
    expect(timeline.time).toBe(0)
    expect(timeline.playing).toBe(true)
  })
})
