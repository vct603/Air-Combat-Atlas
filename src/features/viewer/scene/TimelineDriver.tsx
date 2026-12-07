import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import type { Timeline } from '../../../engine/timeline.ts'

/**
 * Advances the shared timeline once per rendered frame, before any object samples it
 * (negative priority runs first). The canvas renders on demand, so frames are requested
 * only while playing or when the timeline changes (seek, step, speed…).
 */
export function TimelineDriver({ timeline }: { timeline: Timeline }) {
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => timeline.subscribe(() => invalidate()), [timeline, invalidate])

  useFrame((_, delta) => {
    timeline.advance(delta)
    if (timeline.playing) invalidate()
  }, -1)

  return null
}
