import { expect, test, type Page } from '@playwright/test'

/**
 * Smoke tests against a preview build (drafts included). They cover the main user paths of
 * the specification: browse, search, filter, open an entry, use the viewer, go back.
 */

async function gotoHome(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

test.describe('catalogue', () => {
  test('shows cards with image and name only', async ({ page }) => {
    await gotoHome(page)
    const cards = page.locator('main ul > li a')
    await expect(cards.first()).toBeVisible()
    expect(await cards.count()).toBeGreaterThanOrEqual(10)
    await expect(cards.first().locator('img, [role="img"]')).toHaveCount(1)
  })

  test('searches in both languages and by alias', async ({ page }) => {
    await gotoHome(page)
    const search = page.getByRole('searchbox')
    await search.fill('筋斗')
    await expect(page.locator('main ul > li a').first()).toContainText(/Loop|筋斗/)
    await search.fill('stall turn')
    await expect(page.locator('main ul > li a').first()).toContainText(/Hammerhead|失速迴轉/)
    await search.fill('zzqxjv')
    await expect(page.getByText(/No matching entries|找不到符合的條目/)).toBeVisible()
  })

  test('keeps search, filters and scroll position after returning from an entry', async ({ page }) => {
    await gotoHome(page)
    await page.getByRole('searchbox').fill('roll')
    await page.getByRole('button', { name: /Aerobatics|特技飛行/ }).click()
    await expect(page).toHaveURL(/q=roll/)
    await expect(page).toHaveURL(/cat=aerobatics/)
    const firstCard = page.locator('main ul > li a').first()
    const name = (await firstCard.textContent()) ?? ''
    await firstCard.click()
    await expect(page).toHaveURL(/\/maneuver\//)
    await page.goBack()
    await expect(page).toHaveURL(/q=roll/)
    await expect(page.getByRole('searchbox')).toHaveValue('roll')
    await expect(page.getByRole('button', { name: /Aerobatics|特技飛行/ })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('main ul > li a').first()).toHaveText(name)
  })
})

test.describe('maneuver page', () => {
  test('renders the 3D viewer with playback and view controls', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('/maneuver/loop')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Loop|筋斗/)
    await expect(page.locator('canvas')).toBeVisible({ timeout: 20_000 })

    const pause = page.getByRole('button', { name: /^(Pause|暫停)$/ })
    const play = page.getByRole('button', { name: /^(Play|播放)$/ })
    // Playback starts automatically unless reduced motion is requested.
    await expect(pause.or(play)).toBeVisible()
    if (await pause.isVisible()) await pause.click()
    await expect(play).toBeVisible()

    const slider = page.getByRole('slider', { name: /Timeline|時間軸/ })
    await page.getByRole('button', { name: /Next frame|下一格/ }).click()
    await expect(slider).not.toHaveValue('0')

    const top = page.getByRole('button', { name: /^(Top|上視)$/ })
    await top.click()
    await expect(top).toHaveAttribute('aria-pressed', 'true')
    const arrows = page.getByRole('button', { name: /Direction arrows|方向箭頭/ })
    const before = await arrows.getAttribute('aria-pressed')
    await arrows.click()
    await expect(arrows).toHaveAttribute('aria-pressed', before === 'true' ? 'false' : 'true')
    expect(errors).toEqual([])
  })

  test('shows sources, licences and the schematic disclaimer', async ({ page }) => {
    await page.goto('/maneuver/loop')
    await expect(page.getByText(/Schematic animation|示意動畫/).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: /References|參考資料/ })).toBeVisible()
    await expect(page.getByText(/AI/).first()).toBeVisible()
  })

  test('shows a static illustration for entries without animation', async ({ page }) => {
    await page.goto('/maneuver/finger-four')
    await expect(page.getByRole('img', { name: /finger|四指/i }).first()).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
  })

  test('falls back gracefully when WebGL is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type.startsWith('webgl')) return null
        return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest)
      } as typeof HTMLCanvasElement.prototype.getContext
    })
    await page.goto('/maneuver/loop')
    await expect(page.getByText(/WebGL/).first()).toBeVisible()
  })

  test('unknown entries show a not-found message', async ({ page }) => {
    await page.goto('/maneuver/not-a-real-entry')
    await expect(page.getByText(/Entry not found|找不到此條目/)).toBeVisible()
  })
})

test.describe('site', () => {
  test('switches language and theme', async ({ page }) => {
    await gotoHome(page)
    await page.getByRole('button', { name: /^(Settings|設定)$/ }).click()
    const dialog = page.getByRole('dialog', { name: /Settings|設定/ })
    await dialog.getByRole('button', { name: /^(Dark|深色)$/ }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await dialog.getByRole('button', { name: /^繁體中文$/ }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant-TW')
    await page.reload()
    await expect(page.locator('html')).toHaveClass(/dark/)
  })

  test('preview builds are hidden from search engines', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })

  test('static pages and 404 render', async ({ page }) => {
    for (const path of ['/glossary', '/about', '/changelog', '/contributors']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    }
    await page.goto('/no-such-page')
    await expect(page.getByText(/Page not found|找不到頁面/)).toBeVisible()
  })
})

test.describe('Atlas Studio', () => {
  test('creates a local draft and validates it', async ({ page }) => {
    await page.goto('/studio')
    await page.getByRole('button', { name: /New entry|新增條目/ }).click()
    await expect(page.getByRole('tab', { name: /Edit|編輯/ })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByText(/error|錯誤/i).first()).toBeVisible()
    await page.getByRole('tab', { name: /Submit|提交/ }).click()
    await expect(page.getByRole('tabpanel')).toBeVisible()
    await page.reload()
    await expect(page.getByRole('navigation', { name: /My drafts|我的草稿/ }).getByRole('button').first()).toBeVisible()
  })
})
