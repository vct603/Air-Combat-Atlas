import type { Entry } from '../../schema/entry.ts'

export interface CatalogFilters {
  eras: readonly string[]
  categories: readonly string[]
}

/**
 * Cross filtering: an entry matches when it belongs to ANY selected era AND ANY selected
 * category. Entries may belong to several eras and categories.
 */
export function matchesFilters(entry: Entry, filters: CatalogFilters): boolean {
  const eraOk = filters.eras.length === 0 || entry.eras.some((era) => filters.eras.includes(era))
  const categoryOk =
    filters.categories.length === 0 || entry.categories.some((category) => filters.categories.includes(category))
  return eraOk && categoryOk
}

export function parseList(value: string | null): string[] {
  return value ? value.split(',').map((v) => v.trim()).filter(Boolean) : []
}

export function toggleValue(list: readonly string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}
