import { act, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeAll, describe, expect, it } from 'vitest'
import { initI18n } from '../../src/i18n/index.ts'
import { CONTENT } from '../../src/lib/content.ts'
import HomePage from '../../src/pages/HomePage.tsx'

beforeAll(() => {
  initI18n('en')
})

function renderAt(url: string) {
  const router = createMemoryRouter([{ path: '/', Component: HomePage }], { initialEntries: [url] })
  render(<RouterProvider router={router} />)
  return router
}

describe('HomePage', () => {
  it('lists the bundled entries as image + name cards', () => {
    renderAt('/')
    const cards = screen.getAllByRole('link')
    expect(cards.length).toBe(CONTENT.entries.length)
    expect(screen.getByRole('link', { name: /Loop/ })).toHaveProperty('href', expect.stringContaining('/maneuver/loop'))
  })

  it('lists the featured air-combat entries first', () => {
    renderAt('/')
    const featured = CONTENT.entries.filter((e) => e.categories.includes('air-combat')).length
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href') ?? '')
    const firstSlugs = hrefs.slice(0, featured).map((h) => h.replace('/maneuver/', ''))
    for (const slug of firstSlugs) expect(CONTENT.entries.find((e) => e.slug === slug)?.categories).toContain('air-combat')
  })

  it('filters by search query and keeps it in the URL', async () => {
    const router = renderAt('/')
    const input = screen.getByRole('searchbox')
    await act(async () => {
      fireEvent.change(input, { target: { value: 'immelman' } })
    })
    expect(router.state.location.search).toContain('q=immelman')
    expect(screen.getAllByRole('link')[0]?.textContent).toMatch(/Immelmann/)
  })

  it('restores filters from the URL', () => {
    renderAt('/?cat=formation')
    const expected = CONTENT.entries.filter((e) => e.categories.includes('formation'))
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'))
    expect(expected.length).toBeGreaterThan(0)
    expect(hrefs.sort()).toEqual(expected.map((e) => `/maneuver/${e.slug}`).sort())
  })
})
