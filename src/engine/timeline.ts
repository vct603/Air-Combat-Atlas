/**
 * Timeline — the single clock shared by every object in a scene.
 *
 * All animated objects sample their pose from `time` (an absolute value), so pausing,
 * scrubbing, stepping or replaying can never accumulate positional drift.
 */

export const PLAYBACK_SPEEDS = [0.25, 0.5, 1, 1.5, 2] as const
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number]

export interface TimelineState {
  readonly time: number
  readonly duration: number
  readonly fps: number
  readonly playing: boolean
  readonly loop: boolean
  readonly speed: PlaybackSpeed
}

export interface TimelineOptions {
  duration: number
  fps?: number
  loop?: boolean
  speed?: PlaybackSpeed
  playing?: boolean
}

/** Largest real-time step accepted per frame, so a backgrounded tab does not jump ahead. */
export const MAX_FRAME_DELTA = 0.1

export function isPlaybackSpeed(value: number): value is PlaybackSpeed {
  return (PLAYBACK_SPEEDS as readonly number[]).includes(value)
}

export class Timeline {
  #state: TimelineState
  readonly #listeners = new Set<() => void>()

  constructor(options: TimelineOptions) {
    if (!(options.duration > 0)) throw new Error('Timeline duration must be positive')
    this.#state = {
      time: 0,
      duration: options.duration,
      fps: options.fps ?? 30,
      playing: options.playing ?? false,
      loop: options.loop ?? true,
      speed: options.speed ?? 1,
    }
  }

  /** Stable function references for React's useSyncExternalStore. */
  readonly getState = (): TimelineState => this.#state
  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => this.#listeners.delete(listener)
  }

  get time() {
    return this.#state.time
  }
  get duration() {
    return this.#state.duration
  }
  get playing() {
    return this.#state.playing
  }
  /** Index of the frame nearest to the current time. */
  get frame() {
    return Math.round(this.#state.time * this.#state.fps)
  }
  get frameCount() {
    return Math.round(this.#state.duration * this.#state.fps)
  }

  play() {
    const { time, duration, loop } = this.#state
    // Pressing play at the end of a non-looping clip starts it again.
    const restart = !loop && time >= duration
    this.#set({ playing: true, time: restart ? 0 : time })
  }

  pause() {
    if (this.#state.playing) this.#set({ playing: false })
  }

  toggle() {
    if (this.#state.playing) this.pause()
    else this.play()
  }

  replay() {
    this.#set({ time: 0, playing: true })
  }

  seek(time: number) {
    this.#set({ time: this.#clamp(time) })
  }

  /** Moves by whole frames and pauses, for frame-by-frame observation. */
  stepFrames(frames: number) {
    const { fps } = this.#state
    const target = Math.min(this.frameCount, Math.max(0, this.frame + Math.trunc(frames)))
    this.#set({ playing: false, time: this.#clamp(target / fps) })
  }

  setSpeed(speed: number) {
    if (!isPlaybackSpeed(speed)) throw new Error(`Unsupported playback speed: ${speed}`)
    this.#set({ speed })
  }

  setLoop(loop: boolean) {
    this.#set({ loop })
  }

  /**
   * Advances the clock by a real-time delta (seconds). Called once per rendered frame by
   * the scene's driver. Returns true when time changed.
   */
  advance(realDelta: number): boolean {
    const { playing, time, duration, loop, speed } = this.#state
    if (!playing || !(realDelta > 0)) return false
    const next = time + Math.min(realDelta, MAX_FRAME_DELTA) * speed
    if (next < duration) {
      this.#set({ time: next })
    } else if (loop) {
      this.#set({ time: next % duration })
    } else {
      this.#set({ time: duration, playing: false })
    }
    return true
  }

  #clamp(time: number) {
    if (!Number.isFinite(time)) return 0
    return Math.min(this.#state.duration, Math.max(0, time))
  }

  #set(patch: Partial<TimelineState>) {
    const next = { ...this.#state, ...patch }
    const prev = this.#state
    if (
      next.time === prev.time &&
      next.playing === prev.playing &&
      next.loop === prev.loop &&
      next.speed === prev.speed
    ) {
      return
    }
    this.#state = next
    for (const listener of this.#listeners) listener()
  }
}
