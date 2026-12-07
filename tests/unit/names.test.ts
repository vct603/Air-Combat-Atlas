import { describe, expect, it } from 'vitest'
import { entryLabel, entryName, primaryName } from '../../src/lib/names.ts'

describe('entry names', () => {
  it('lead with the English original and show Chinese underneath', () => {
    const name = entryName({ 'zh-TW': '半滾倒轉', en: 'Split-S' })
    expect(name.primary).toMatchObject({ text: 'Split-S', lang: 'en' })
    expect(name.secondary).toMatchObject({ text: '半滾倒轉', lang: 'zh-TW' })
    expect(entryLabel({ 'zh-TW': '半滾倒轉', en: 'Split-S' })).toBe('Split-S 半滾倒轉')
  })

  it('fall back to Chinese when the English name is missing', () => {
    const name = entryName({ 'zh-TW': '草稿', en: '' })
    expect(name.primary).toMatchObject({ text: '草稿', lang: 'zh-TW' })
    expect(name.secondary).toBeNull()
    expect(primaryName({ 'zh-TW': '草稿', en: '  ' })).toBe('草稿')
  })

  it('do not repeat identical names', () => {
    expect(entryName({ 'zh-TW': 'TOPGUN', en: 'TOPGUN' }).secondary).toBeNull()
  })
})
