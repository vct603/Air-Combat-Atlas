import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { PlaybackSpeed } from '../../engine/timeline.ts'

export interface DisplayToggles {
  trajectory: boolean
  arrows: boolean
  labels: boolean
  grid: boolean
  annotations: boolean
}

export const DISPLAY_KEYS = ['trajectory', 'arrows', 'labels', 'grid', 'annotations'] as const

/** Defaults stay minimal (spec §5): only the trajectory and a subtle ground grid. */
export const DEFAULT_DISPLAY: DisplayToggles = {
  trajectory: true,
  arrows: false,
  labels: false,
  grid: true,
  annotations: false,
}

interface DisplaySettingsState extends DisplayToggles {
  speed: PlaybackSpeed
  loop: boolean
  toggle: (key: keyof DisplayToggles) => void
  setSpeed: (speed: PlaybackSpeed) => void
  setLoop: (loop: boolean) => void
}

/** Viewer display preferences, remembered across entries and visits. */
export const useDisplaySettings = create<DisplaySettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_DISPLAY,
      speed: 1,
      loop: true,
      toggle: (key) => set((s) => ({ [key]: !s[key] }) as Partial<DisplaySettingsState>),
      setSpeed: (speed) => set({ speed }),
      setLoop: (loop) => set({ loop }),
    }),
    { name: 'aca:viewer', version: 1, storage: createJSONStorage(() => localStorage) },
  ),
)

export function selectToggles(s: DisplayToggles): DisplayToggles {
  return { trajectory: s.trajectory, arrows: s.arrows, labels: s.labels, grid: s.grid, annotations: s.annotations }
}
