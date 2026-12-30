import { test, expect } from '@playwright/test'
import { captureConsoleErrors } from './helpers/errors'

/**
 * Smoke tests covering both page kinds this template ships:
 *   - '/'      → the static landing (top level of src/pages/): no providers,
 *                so no auth fetch and no records WebSocket on load.
 *   - '/home'  → a dynamic page (under src/pages/(app)/): the providers mount,
 *                the nav shell renders, and the records WebSocket connects.
 *
 * The "static contract" test is the guardrail for the per-page opt-out: if
 * someone moves the providers back up into _app.tsx, it fails.
 */

/** Wait for the React app shell (present on every page). */
async function waitForApp(page: import('@playwright/test').Page) {
  await page.waitForSelector('[data-testid="app-root"]', { timeout: 15000 })
}

test.describe('Smoke tests', () => {
  test('static landing loads without JS errors', async ({ page }) => {
    const errors = captureConsoleErrors(page)
    await page.goto('/')
    await waitForApp(page)
    await expect(page.getByTestId('static-landing')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('landing carries one title, one description, one canonical', async ({ page }) => {
    // <Seo> (src/pages/index.tsx, values from src/seo.ts) hoists these into
    // <head>. Exactly one of each: index.html ships no static description or
    // canonical, because React 19 would not dedupe against them on mount.
    await page.goto('/')
    await expect(page.getByTestId('static-landing')).toBeVisible()
    await expect(page).toHaveTitle(/\S/)
    expect(await page.locator('head meta[name="description"]').count()).toBe(1)
    expect(await page.locator('head link[rel="canonical"]').count()).toBe(1)
  })

  test('static contract: landing fires no auth request, opens no websocket', async ({ page }) => {
    const offenders: string[] = []
    page.on('request', (req) => {
      if (req.url().includes('/api/auth/')) offenders.push(req.url())
    })
    // Only the DO room route counts — vite's own HMR socket is a dev artifact.
    page.on('websocket', (ws) => {
      if (new URL(ws.url()).pathname.startsWith('/ws/')) offenders.push(`ws: ${ws.url()}`)
    })
    await page.goto('/')
    await expect(page.getByTestId('static-landing')).toBeVisible()
    await page.waitForTimeout(1500)
    expect(offenders).toEqual([])
  })

  test('dynamic app boundary mounts on /home', async ({ page }) => {
    await page.goto('/home')
    await expect(page.getByTestId('app-navigation')).toBeVisible({ timeout: 15000 })
  })

  test('landing eyebrow clears the brand on desktop and mobile', async ({ page }) => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 700 }, { width: 360, height: 560 }]) {
      await page.setViewportSize(viewport)
      await page.goto('/')
      const brand = await page.getByRole('link', { name: 'Wayvia home', exact: true }).boundingBox()
      const eyebrow = await page.getByText('GOOD PLANS BEGIN WITH YOUR PEOPLE').boundingBox()
      expect(brand).not.toBeNull()
      expect(eyebrow).not.toBeNull()
      expect(eyebrow!.y - (brand!.y + brand!.height)).toBeGreaterThanOrEqual(20)
    }
  })

  test('landing introduction rests as four captioned photos with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await waitForApp(page)
    const scene = page.locator('section.scene')
    await expect(scene).not.toHaveClass(/scene-live/)
    for (const caption of ['San Diego, California', 'Kyoto, Japan', 'Swiss Alps, Switzerland', 'Barcelona, Spain']) {
      await expect(scene.getByText(caption, { exact: true })).toBeVisible()
    }
    const height = await scene.evaluate((element) => element.getBoundingClientRect().height)
    expect(height).toBeLessThan(900 * 1.5)
  })

  test('landing introduction pins and plays all four places with motion', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 657 })
    await page.goto('/')
    await waitForApp(page)
    const scene = page.locator('section.scene')
    await expect(scene).toHaveClass(/scene-live/)
    const { top, run } = await scene.evaluate((element) => ({ top: element.getBoundingClientRect().top + window.scrollY, run: element.offsetHeight - window.innerHeight }))
    const shown: string[] = []
    for (const at of [0.3, 0.5, 0.7, 0.95]) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(top + run * at))
      await page.waitForTimeout(900)
      shown.push(await scene.evaluate((element) => {
        const layers = [...element.querySelectorAll<HTMLElement>('.dest-layer')]
        const visible = layers.filter((layer) => Number(getComputedStyle(layer).opacity) > 0.5).pop()
        return visible?.querySelector('figcaption')?.textContent ?? ''
      }))
    }
    expect(shown).toEqual(['San Diego, California', 'Kyoto, Japan', 'Swiss Alps, Switzerland', 'Barcelona, Spain'])
  })

  test('landing demos update locally without requests', async ({ page }) => {
    const requests: string[] = []
    await page.goto('/')
    await waitForApp(page)
    page.on('request', (req) => { if (req.url().includes('/api/')) requests.push(req.url()) })
    await page.getByRole('button', { name: /^Vote for Balboa Park museums/ }).click()
    await expect(page.getByRole('button', { name: /^Vote for Balboa Park museums/ })).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'Plan Sunset Cliffs picnic for Sunday' }).click()
    await expect(page.locator('.showcase-live')).toHaveText('You planned Sunset Cliffs picnic for Sunday.')
    await expect(page.locator('.budget-figures strong').first()).toHaveText('$445')
    expect(requests).toEqual([])
  })

  test('landing gallery chooses a place by keyboard and carries it to the workspace', async ({ page }) => {
    await page.addInitScript(() => {
      const saved: string[] = []
      Object.assign(window, { savedDestinations: saved })
      const setItem = Storage.prototype.setItem
      Storage.prototype.setItem = function (key: string, value: string) { if (key === 'wayvia-pending-destination') saved.push(value); return setItem.call(this, key, value) }
    })
    await page.goto('/')
    await waitForApp(page)
    const first = page.getByRole('button', { name: 'Plan a trip to San Diego, California' })
    await first.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('button', { name: 'Plan a trip to Kyoto, Japan' })).toBeFocused()
    await expect(page.locator('.gallery-place.is-shown h3')).toHaveText('Kyoto')
    await expect(page.locator('.gallery-start')).toHaveText(/Plan a trip to Kyoto/)
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/home$/)
    expect(await page.evaluate(() => (window as unknown as { savedDestinations: string[] }).savedDestinations)).toContain('Kyoto, Japan')
  })

  test('landing gallery rests fanned and still with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await waitForApp(page)
    const gallery = page.locator('#destinations')
    await gallery.scrollIntoViewIfNeeded()
    await expect(gallery).not.toHaveClass(/gallery-live/)
    await expect(page.getByRole('heading', { name: 'The world awaits.' })).toBeVisible()
    await expect(page.locator('.hand-card')).toHaveCount(6)
    const angles = await page.locator('.hand-slot').evaluateAll(slots => slots.map(slot => parseFloat(getComputedStyle(slot).rotate)))
    expect(angles).toEqual([-20, -12, -4, 4, 12, 20])
  })

  test('how it works flight lights each step as the plane passes it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await waitForApp(page)
    const section = page.locator('#how-it-works')
    await expect(section).toHaveClass(/flight-ready/)
    const steps = section.locator('.flight-step')
    await section.evaluate(element => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - window.innerHeight))
    await expect(steps.nth(0)).not.toHaveClass(/is-reached/)
    await section.evaluate(element => window.scrollTo(0, element.getBoundingClientRect().bottom + window.scrollY))
    for (let index = 0; index < 3; index++) await expect(steps.nth(index)).toHaveClass(/is-reached/)
    await section.evaluate(element => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - window.innerHeight))
    await expect(steps.nth(0)).not.toHaveClass(/is-reached/)
  })

  test('how it works rests as a finished route with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await waitForApp(page)
    const section = page.locator('#how-it-works')
    await expect(section.getByRole('heading', { name: 'From first idea to takeoff.' })).toBeAttached()
    await expect(section.locator('ol > li')).toHaveCount(3)
    for (let index = 0; index < 3; index++) await expect(section.locator('.flight-step').nth(index)).toHaveClass(/is-reached/)
  })

  test('sign-in button visible when logged out', async ({ page }) => {
    await page.goto('/home')
    await expect(page.getByTestId('nav-sign-in-button')).toBeVisible({ timeout: 15000 })
    await expect(page.getByTestId('nav-user-name')).toHaveCount(0)
  })

  test('unknown route shows 404', async ({ page }) => {
    await page.goto('/nonexistent-page-xyz')
    await waitForApp(page)
    await expect(page.locator('text=404')).toBeVisible()
  })
})
