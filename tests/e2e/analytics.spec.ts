import { test, expect, type Page } from '@playwright/test'

type Event = { event_type: string; search_query?: string; taste_tags?: string[] }

/** Records events instead of saving them. logEvent skips automated browsers, so the page must look like a normal one. */
async function recordEvents(page: Page, webdriver = false) {
  const events: Event[] = []
  await page.route('**/api/events', (route) => {
    events.push(route.request().postDataJSON())
    return route.fulfill({ json: { ok: true } })
  })
  if (!webdriver) {
    await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }))
  }
  return events
}

const searches = (events: Event[]) => events.filter((e) => e.event_type === 'search_submitted').map((e) => e.search_query)

async function search(page: Page, query: string) {
  const input = page.locator('input[aria-label="Search places by vibe"]:visible')
  await input.fill(query)
  await input.press('Enter')
  await expect(page.getByText(/Matched for:/).first()).toBeVisible()
}

test('automated browsers record nothing', async ({ page }) => {
  const events = await recordEvents(page, true)
  await page.goto('/', { waitUntil: 'networkidle' })
  await search(page, 'cozy')
  expect(events).toEqual([])
})

test('a search is recorded once, not again on Back, reload or a new city', async ({ page }) => {
  const events = await recordEvents(page)
  await page.goto('/', { waitUntil: 'networkidle' })
  await search(page, 'cozy')

  await page.locator('a[href^="/place/"]').first().click()
  await page.waitForURL(/\/place\//)
  await page.goBack()
  await expect(page.getByText(/Matched for:/).first()).toBeVisible()
  await page.reload({ waitUntil: 'networkidle' })

  await page.getByRole('button', { name: /everywhere/i }).first().click()
  const rerun = page.waitForResponse(/\/api\/search\?.*city_id=/)
  await page.getByRole('button', { name: 'London', exact: true }).click()
  await rerun

  await expect.poll(() => events.some((e) => e.event_type === 'city_selected')).toBe(true)
  expect(searches(events)).toEqual(['cozy'])
})

test('a tag is recorded when added or swapped, not when removed', async ({ page }) => {
  const events = await recordEvents(page)
  await page.goto('/?taste=cozy&intent=date', { waitUntil: 'networkidle' })
  const removeDate = page.getByRole('button', { name: 'Remove date filter' })
  await removeDate.click()
  await expect(removeDate).toBeHidden() // the URL changes just before the page does
  await page.locator('select[aria-label=Vibe]').selectOption('dim')
  await page.waitForURL(/\?taste=dim$/)
  await expect.poll(() => events.length).toBeGreaterThan(0)
  expect(events.map((e) => [e.event_type, e.taste_tags])).toEqual([['tag_applied', ['dim']]])
})

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false })

  test('the top bar records a search once, from home and from another page', async ({ page }) => {
    const events = await recordEvents(page)
    await page.goto('/', { waitUntil: 'networkidle' })
    await search(page, 'cozy')
    await page.goto('/submit', { waitUntil: 'networkidle' })
    await search(page, 'dim')
    await expect.poll(() => searches(events)).toEqual(['cozy', 'dim'])
  })
})
