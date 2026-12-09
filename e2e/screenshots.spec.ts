import { test, expect } from './fixtures'
import { sampleApi } from './sampleData'

// One full-page screenshot per page, desktop and mobile, attached to the HTML report (npm run test:e2e:report).
// Pages render sample data under a frozen clock, so a visual change is a real change.
const pages = ['/', '/accounts', '/budget', '/cashflow', '/profile', '/settings', '/transactions']
const sizes = { desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } }

for (const [size, viewport] of Object.entries(sizes)) {
  for (const path of pages) {
    test(`screenshot ${path} ${size}`, async ({ page, api, signedIn }, testInfo) => {
      void signedIn
      const errors: string[] = []
      page.on('pageerror', e => errors.push(e.message)) // a crashed page renders blank, so fail instead of screenshotting it
      Object.assign(api, sampleApi)
      await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'))
      await page.setViewportSize(viewport)
      await page.goto(path)
      await page.getByRole('heading', { level: 1 }).first().waitFor()
      await page.waitForLoadState('networkidle')
      expect(errors).toEqual([])
      await expect(page.getByText(/could not|try again|no mock/i)).toHaveCount(0) // error banners from an unmocked endpoint
      await testInfo.attach(`${path} ${size}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
    })
  }
}

// Public pages: no sign-in, so /api/me answers 401 and the app shows the signed-out view.
for (const [size, viewport] of Object.entries(sizes)) {
  for (const path of ['/', '/privacy', '/terms']) {
    test(`screenshot ${path} signed out ${size}`, async ({ page }, testInfo) => {
      await page.route(url => url.pathname === '/api/me', route => route.fulfill({ status: 401, json: {} }))
      await page.setViewportSize(viewport)
      await page.goto(path)
      await page.getByRole('heading', { level: 1 }).first().waitFor()
      await testInfo.attach(`${path} signed out ${size}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
    })
  }
}

// The cash flow month detail only appears after clicking a month.
for (const [size, viewport] of Object.entries(sizes)) {
  test(`screenshot /cashflow month detail ${size}`, async ({ page, api, signedIn }, testInfo) => {
    void signedIn
    Object.assign(api, sampleApi)
    await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'))
    await page.setViewportSize(viewport)
    await page.goto('/cashflow')
    await page.getByRole('button', { name: /See transactions for December 2026/ }).click()
    await expect(page.getByText('City Power')).toBeVisible()
    await expect(page.getByText(/could not|try again|no mock/i)).toHaveCount(0)
    await testInfo.attach(`/cashflow month detail ${size}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
  })
}
