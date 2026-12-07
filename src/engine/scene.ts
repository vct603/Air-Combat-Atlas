/** Scene Manager configuration: colours and lighting shared by viewer, previews and thumbnails. */

export interface ScenePalette {
  background: string
  fog: string
  grid: string
  gridSection: string
  trajectory: string
  trajectoryFaint: string
  arrow: string
  aircraftBody: string
  aircraftAccent: string
  hemisphereSky: string
  hemisphereGround: string
}

export const SCENE_PALETTES = {
  light: {
    background: '#eef2f6',
    fog: '#eef2f6',
    grid: '#cfd8e1',
    gridSection: '#a9b6c3',
    trajectory: '#0b6bcb',
    trajectoryFaint: '#9db4ca',
    arrow: '#0b6bcb',
    aircraftBody: '#64748b',
    aircraftAccent: '#0b6bcb',
    hemisphereSky: '#ffffff',
    hemisphereGround: '#8b98a6',
  },
  dark: {
    background: '#0d1117',
    fog: '#0d1117',
    grid: '#1f2a36',
    gridSection: '#2f3d4c',
    trajectory: '#58a6ff',
    trajectoryFaint: '#35506b',
    arrow: '#58a6ff',
    aircraftBody: '#dfe5eb',
    aircraftAccent: '#58a6ff',
    hemisphereSky: '#cfe0ff',
    hemisphereGround: '#202833',
  },
  /** Fixed palette for catalogue thumbnails, readable on both light and dark pages. */
  thumbnail: {
    background: '#dde5ed',
    fog: '#dde5ed',
    grid: '#c3cfdb',
    gridSection: '#a3b2c1',
    trajectory: '#0b6bcb',
    trajectoryFaint: '#0b6bcb',
    arrow: '#0b6bcb',
    aircraftBody: '#5b6b7c',
    aircraftAccent: '#0b6bcb',
    hemisphereSky: '#ffffff',
    hemisphereGround: '#8b98a6',
  },
} as const satisfies Record<string, ScenePalette>

export type ScenePaletteName = keyof typeof SCENE_PALETTES

/**
 * Distinct colours for multi-aircraft scenes (Okabe–Ito based, colour-blind friendly).
 * Tracks are also labelled by name, so colour is never the only cue.
 */
export const TRACK_COLORS = ['#0b6bcb', '#d55e00', '#009e73', '#cc79a7', '#e69f00', '#56b4e9'] as const

export function trackColor(index: number, fallback: string): string {
  return index === 0 ? fallback : (TRACK_COLORS[index % TRACK_COLORS.length] ?? fallback)
}
