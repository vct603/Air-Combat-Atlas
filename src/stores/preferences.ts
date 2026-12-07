import { useEffect, useSyncExternalStore } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { detectLanguage } from '../i18n/index.ts'
import type { Locale } from '../schema/common.ts'

export type ThemePreference = 'system' | 'light' | 'dark'
export type MotionPreference = 'system' | 'reduce' | 'full'

interface PreferencesState {
  language: Locale
  theme: ThemePreference
  motion: MotionPreference
  /** `null` = device default (on for hover-capable pointers). */
  hoverPreview: boolean | null
  setLanguage: (language: Locale) => void
  setTheme: (theme: ThemePreference) => void
  setMotion: (motion: MotionPreference) => void
  setHoverPreview: (enabled: boolean) => void
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      language: detectLanguage(),
      theme: 'system',
      motion: 'system',
      hoverPreview: null,
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setMotion: (motion) => set({ motion }),
      setHoverPreview: (hoverPreview) => set({ hoverPreview }),
    }),
    {
      name: 'aca:preferences',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ language, theme, motion, hoverPreview }) => ({ language, theme, motion, hoverPreview }),
    },
  ),
)

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === 'undefined' || !window.matchMedia) return () => {}
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false),
    () => false,
  )
}

/** Non-reactive check, for code that runs once (e.g. deciding whether to autoplay). */
export function prefersReducedMotionNow(): boolean {
  const motion = usePreferences.getState().motion
  if (motion !== 'system') return motion === 'reduce'
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export function useReducedMotion(): boolean {
  const motion = usePreferences((s) => s.motion)
  const systemReduce = useMediaQuery('(prefers-reduced-motion: reduce)')
  return motion === 'reduce' || (motion === 'system' && systemReduce)
}

export function useIsDark(): boolean {
  const theme = usePreferences((s) => s.theme)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  return theme === 'dark' || (theme === 'system' && systemDark)
}

export function useCanHover(): boolean {
  return useMediaQuery('(hover: hover) and (pointer: fine)')
}

/** Whether animated hover previews may be shown on this device right now. */
export function useHoverPreviewEnabled(): boolean {
  const setting = usePreferences((s) => s.hoverPreview)
  const canHover = useCanHover()
  const reduced = useReducedMotion()
  return canHover && !reduced && (setting ?? true)
}

/** Applies theme and motion preferences to the document. */
export function useApplyPreferences() {
  const dark = useIsDark()
  const reduced = useReducedMotion()
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', dark)
    root.style.colorScheme = dark ? 'dark' : 'light'
  }, [dark])
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduced)
  }, [reduced])
}
