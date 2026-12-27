import { test, expect, type Page } from '@playwright/test'

const cards = (page: Page) => page.locator('a[href^="/place/"]')

async function openFirstPlace(page: Page) {
  await cards(page).first().click()
  await page.waitForURL(/\/place\//)
}

test('headline filter survives the browser Back button', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const unfiltered = await cards(page).count()
  await page.locator('select[aria-label=Vibe]').selectOption('loud')
  await page.waitForURL(/taste=loud/)
  await expect(cards(page)).not.toHaveCount(unfiltered)
  const filtered = await cards(page).count()

  await openFirstPlace(page)
  await page.goBack()
  await page.waitForURL(/taste=loud/)
  await expect(cards(page)).toHaveCount(filtered)
})

test('the Back arrow returns to Saved, or to the filtered feed', async ({ page }) => {
  await page.goto('/?taste=loud', { waitUntil: 'networkidle' })
  const id = (await cards(page).first().getAttribute('href'))!.split('/').pop()
  await page.evaluate((v) => localStorage.setItem('vibe_bookmarks', JSON.stringify([v])), id)

  await page.goto('/saved')
  await openFirstPlace(page)
  await page.getByRole('link', { name: 'Back to places' }).click()
  await expect(page).toHaveURL(/\/saved$/)

  await page.goto('/?taste=loud', { waitUntil: 'networkidle' })
  await openFirstPlace(page)
  await page.getByRole('link', { name: 'Back to places' }).click()
  await expect(page).toHaveURL(/\/\?taste=loud$/)
})

test('a failed load offers a retry that works', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.route('**/rest/v1/**', (route) => route.abort())
  await page.locator('select[aria-label=Vibe]').selectOption('loud')
  const failure = page.getByText('We couldn’t load the places')
  await expect(failure).toBeVisible({ timeout: 15_000 })
  await page.unroute('**/rest/v1/**')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(failure).toBeHidden()
  await expect(cards(page).first()).toBeVisible()
})

test('submit form explains each problem and sends nothing', async ({ page }) => {
  let sent = false
  await page.route('**/api/submit', (route) => { sent = true; return route.abort() })
  await page.goto('/submit', { waitUntil: 'networkidle' })
  await page.locator('#bookingUrl').fill('javascript:alert(1)')
  await page.locator('#socialUrl').fill('https://example.com')
  await page.getByRole('button', { name: 'Submit place' }).click()
  await expect(page.locator('#placeName')).toBeFocused()
  await expect(page.locator('[id$="-error"]')).toHaveCount(5)
  expect(sent).toBe(false)
})

test('submit API rejects links that are not http(s)', async ({ request }) => {
  const submit = (links: Record<string, string>) =>
    request.post('/api/submit', {
      data: {
        place_name: 'Test',
        // No such city: if validation ever breaks, the foreign key still blocks the insert
        city_id: '00000000-0000-0000-0000-000000000000',
        submitter_email: 'test@example.com',
        ...links,
      },
    })
  const booking = await submit({ booking_url: 'javascript:alert(1)' })
  expect(booking.status()).toBe(400)
  expect((await booking.json()).error).toContain('Booking URL')
  const social = await submit({ social_url: 'javascript://www.tiktok.com/%0aalert(1)' })
  expect(social.status()).toBe(400)
  expect((await social.json()).error).toContain('Social URL')
})

test('a place page works when the browser blocks storage', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const href = await cards(page).first().getAttribute('href')
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError') } })
  })
  await page.goto(href!, { waitUntil: 'networkidle' })
  await expect(page.getByRole('button', { name: /^Save / }).first()).toBeVisible()
  await expect(page.getByText('Something went wrong')).toBeHidden()
})

test.describe('desktop city menu', () => {
  test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false })

  test('closes on outside click and accepts a choice when buttons take no focus', async ({ page }) => {
    // Safari on Mac does not focus a clicked button; focus drops to the page instead
    await page.addInitScript(() => {
      document.addEventListener('mousedown', (e) => {
        e.preventDefault()
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      }, true)
    })
    await page.goto('/', { waitUntil: 'networkidle' })
    const trigger = page.locator('aside button[aria-expanded]').first()
    const berlin = page.locator('aside').getByRole('button', { name: 'Berlin', exact: true })

    await trigger.click()
    await expect(berlin).toBeVisible()
    await page.getByText(/^\d+ places$/).click()
    await expect(berlin).toBeHidden()

    await page.goto('/', { waitUntil: 'networkidle' })
    await trigger.focus()
    await page.keyboard.press('Enter')
    await berlin.click()
    await expect(trigger).toHaveText(/Berlin/)
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  test('closes when the keyboard leaves it', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    const trigger = page.locator('aside button[aria-expanded]').first()
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Shift+Tab')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })
})
