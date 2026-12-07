import { describe, expect, it } from 'vitest'
import { matchesFilters, parseList, toggleValue } from '../../src/features/catalog/filters.ts'
import { createSearchIndex, normalizeQuery } from '../../src/features/catalog/search.ts'
import { entries, entry } from './fixtures.ts'

const index = createSearchIndex(entries)
const top = (query: string) => index.search(query)[0]

describe('catalogue search', () => {
  it('finds entries by Chinese and English names', () => {
    expect(top('筋斗')).toBe('loop')
    expect(top('Immelmann turn')).toBe('immelmann-turn')
  })

  it('finds entries by alias and abbreviation', () => {
    expect(top('stall turn')).toBe('hammerhead')
    expect(top('Cuban 8')).toBe('cuban-eight')
    expect(top('Schwarm')).toBe('finger-four')
  })

  it('tolerates case, spacing, hyphens, full-width characters and typos', () => {
    expect(top('splits')).toBe('split-s')
    expect(top('ＳＰＬＩＴ－Ｓ')).toBe('split-s')
    expect(top('imelman')).toBe('immelmann-turn')
    expect(top('pugachev cobar')).toBe('pugachev-cobra')
  })

  it('ranks an exact name above aliases that merely contain it', () => {
    expect(top('Loop')).toBe('loop')
    expect(top('尾旋')).toBe('spin')
    expect(index.search('筋斗').slice(1)).toContain('avalanche')
  })

  it('returns everything for an empty query and nothing for nonsense', () => {
    expect(index.search('  ')).toHaveLength(entries.length)
    expect(index.search('zzqxjv')).toEqual([])
  })

  it('normalizes queries', () => {
    expect(normalizeQuery('  ＡＢＣ ')).toBe('abc')
  })
})

describe('catalogue filters', () => {
  const loop = entry('loop')

  it('combines eras OR-wise and categories OR-wise, and the two groups AND-wise', () => {
    expect(matchesFilters(loop, { eras: [], categories: [] })).toBe(true)
    expect(matchesFilters(loop, { eras: ['ww2', 'modern'], categories: [] })).toBe(true)
    expect(matchesFilters(loop, { eras: ['modern'], categories: ['formation'] })).toBe(false)
    expect(matchesFilters(loop, { eras: ['modern'], categories: ['formation', 'aerobatics'] })).toBe(true)
  })

  it('parses and toggles URL lists', () => {
    expect(parseList('a, b,,c')).toEqual(['a', 'b', 'c'])
    expect(parseList(null)).toEqual([])
    expect(toggleValue(['a'], 'b')).toEqual(['a', 'b'])
    expect(toggleValue(['a', 'b'], 'a')).toEqual(['b'])
  })
})
