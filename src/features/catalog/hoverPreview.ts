import { create } from 'zustand'

/** The single card currently allowed to show an animated preview (at most one WebGL scene). */
export const useHoverPreview = create<{ slug: string | null; set: (slug: string | null) => void }>((set) => ({
  slug: null,
  set: (slug) => set({ slug }),
}))
