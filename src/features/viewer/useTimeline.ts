import { useRef, useSyncExternalStore } from 'react'
import type { Timeline, TimelineState } from '../../engine/timeline.ts'

export function useTimelineState(timeline: Timeline): TimelineState {
  return useSyncExternalStore(timeline.subscribe, timeline.getState, timeline.getState)
}

/** Re-renders only when the selected value changes (compared with Object.is). */
export function useTimelineSelector<T>(timeline: Timeline, selector: (state: TimelineState) => T): T {
  const last = useRef<{ value: T } | null>(null)
  const getSnapshot = () => {
    const next = selector(timeline.getState())
    if (last.current && Object.is(last.current.value, next)) return last.current.value
    last.current = { value: next }
    return next
  }
  return useSyncExternalStore(timeline.subscribe, getSnapshot, getSnapshot)
}
