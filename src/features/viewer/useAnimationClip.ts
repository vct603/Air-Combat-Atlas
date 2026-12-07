import { useEffect, useState } from 'react'
import { createClip, type AnimationClip } from '../../engine/animation.ts'
import { assetUrl } from '../../lib/assets.ts'
import { animationDataSchema } from '../../schema/animation.ts'

const cache = new Map<string, Promise<AnimationClip>>()

/** Fetches, validates and prepares an animation resource. Results are cached per id. */
export function loadAnimationClip(id: string): Promise<AnimationClip> {
  let promise = cache.get(id)
  if (!promise) {
    promise = fetch(assetUrl(`animations/${id}.json`))
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status} for animation "${id}"`)
        return response.json() as Promise<unknown>
      })
      .then((json) => createClip(animationDataSchema.parse(json)))
    promise.catch(() => cache.delete(id))
    cache.set(id, promise)
  }
  return promise
}

export type ClipState =
  | { status: 'loading'; clip?: undefined; error?: undefined }
  | { status: 'ready'; clip: AnimationClip; error?: undefined }
  | { status: 'error'; clip?: undefined; error: Error }

export function useAnimationClip(id: string | undefined): ClipState & { retry: () => void } {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ key: string; value: ClipState } | null>(null)
  const key = `${id ?? ''}#${attempt}`

  useEffect(() => {
    if (!id) return
    let cancelled = false
    loadAnimationClip(id).then(
      (clip) => !cancelled && setState({ key, value: { status: 'ready', clip } }),
      (error: unknown) =>
        !cancelled &&
        setState({ key, value: { status: 'error', error: error instanceof Error ? error : new Error(String(error)) } }),
    )
    return () => {
      cancelled = true
    }
  }, [id, key])

  const value: ClipState = state && state.key === key ? state.value : { status: 'loading' }
  return {
    ...value,
    retry: () => {
      if (id) cache.delete(id)
      setAttempt((n) => n + 1)
    },
  }
}
