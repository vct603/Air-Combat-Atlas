import { create } from 'zustand'
import { readJson, writeJson } from '../../lib/storage.ts'
import type { Entry } from '../../schema/entry.ts'

/**
 * Local drafts for Atlas Studio. Drafts never leave the browser until the contributor
 * exports them; nothing is sent to a server.
 */
export interface Draft {
  key: string
  entry: Entry
  /** Id of the existing entry this draft edits, if any. */
  baseId?: string
  createdAt: string
  updatedAt: string
}

const STORAGE_KEY = 'aca:studio:drafts'

interface DraftState {
  drafts: Record<string, Draft>
  activeKey: string | null
  saveError: boolean
  lastSaved: string | null
  create: (entry: Entry, baseId?: string) => string
  update: (key: string, entry: Entry) => void
  remove: (key: string) => void
  setActive: (key: string | null) => void
}

function newKey(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export const useDrafts = create<DraftState>((set, get) => {
  const persist = (drafts: Record<string, Draft>) => {
    const ok = writeJson(STORAGE_KEY, drafts)
    set({ saveError: !ok, lastSaved: ok ? new Date().toISOString() : get().lastSaved })
  }
  return {
    drafts: typeof window === 'undefined' ? {} : readJson<Record<string, Draft>>(STORAGE_KEY, {}),
    activeKey: null,
    saveError: false,
    lastSaved: null,
    create: (entry, baseId) => {
      const key = newKey()
      const now = new Date().toISOString()
      const drafts = { ...get().drafts, [key]: { key, entry, baseId, createdAt: now, updatedAt: now } }
      set({ drafts, activeKey: key })
      persist(drafts)
      return key
    },
    update: (key, entry) => {
      const current = get().drafts[key]
      if (!current) return
      const drafts = { ...get().drafts, [key]: { ...current, entry, updatedAt: new Date().toISOString() } }
      set({ drafts })
      persist(drafts)
    },
    remove: (key) => {
      const drafts = { ...get().drafts }
      delete drafts[key]
      set({ drafts, activeKey: get().activeKey === key ? null : get().activeKey })
      persist(drafts)
    },
    setActive: (activeKey) => set({ activeKey }),
  }
})
