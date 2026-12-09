import { test, expect } from './fixtures'
import { sampleApi } from './sampleData'

// Budget history and the Home net worth trend, on sample data under a frozen clock (7 Dec 2026).
const sizes = { desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } }

test.beforeEach(async ({ page, api, signedIn }) => {
  void signedIn
  Object.assign(api, sampleApi)
  await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'))
})

for (const [size, viewport] of Object.entries(sizes)) {
  test(`budget shows past periods ${size}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport)
    await page.goto('/budget')
    await expect(page.getByRole('heading', { name: 'Past periods' })).toBeVisible()
    await expect(page.getByText('Under budget in 2 of 3 periods.')).toBeVisible()
    await expect(page.getByText('Over by $110.00')).toBeVisible() // October: 1610 against 1500
    await expect(page.getByText('Under budget', { exact: true })).toHaveCount(2)
    await page.waitForLoadState('networkidle')
    await testInfo.attach(`budget history ${size}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
  })

  test(`home shows the net worth change and trend ${size}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    // 2450.32 now against 2000 on 7 Nov, 30 days ago.
    const change = page.getByText('+$450.32 since Nov 7, 2026')
    await expect(change).toBeVisible()
    await expect(change).toHaveAttribute('style', /color-text-success/)
    await expect(page.getByRole('img', { name: 'Net worth since Nov 7, 2026' })).toBeVisible()
    await page.waitForLoadState('networkidle')
    await testInfo.attach(`home net worth trend ${size}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
  })
}

test('the range control changes the change and the chart', async ({ page, api }, testInfo) => {
  api['/api/networth/history'] = [['2026-06-07', 1500], ['2026-09-07', 1800], ['2026-11-07', 2000], ['2026-12-01', 2300], ['2026-12-07', 2450.32]]
    .map(([day, assets]) => ({ day, currencyCode: 'USD', assets, liabilities: 0 }))
  await page.goto('/')
  await expect(page.getByText('+$450.32 since Nov 7, 2026')).toBeVisible() // 3M is the default
  await page.getByRole('radio', { name: '1Y' }).click()
  await expect(page.getByText('+$950.32 since Jun 7, 2026')).toBeVisible()
  await page.getByRole('radio', { name: '1M' }).click()
  await expect(page.getByText('+$450.32 since Nov 7, 2026')).toBeVisible()
  await page.getByRole('radio', { name: '1Y' }).click()
  await testInfo.attach('home net worth one year desktop', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
})

test('hovering the chart reads out that day, and it shows the latest day otherwise', async ({ page }, testInfo) => {
  await page.goto('/')
  const chart = page.getByRole('img', { name: /Net worth since/ })
  await expect(page.getByText('Dec 7, 2026 · $2,450.32')).toBeVisible()
  await chart.hover({ position: { x: 1, y: 60 } }) // the far left of the chart is the first day, 7 Nov
  await expect(page.getByText('Nov 7, 2026 · $2,000.00')).toBeVisible()
  await testInfo.attach('home net worth hover desktop', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
  await page.mouse.move(5, 5)
  await expect(page.getByText('Dec 7, 2026 · $2,450.32')).toBeVisible()
})

test('past periods sit under the transactions that count for the budget', async ({ page }) => {
  await page.goto('/budget')
  const transactions = await page.getByText("Trader Joe's", { exact: true }).boundingBox()
  const periods = await page.getByRole('heading', { name: 'Past periods' }).boundingBox()
  expect(periods!.y).toBeGreaterThan(transactions!.y)
})

test('a falling net worth is red', async ({ page, api }, testInfo) => {
  api['/api/networth/history'] = [['2026-11-07', 3000], ['2026-12-01', 2700], ['2026-12-07', 2450.32]]
    .map(([day, assets]) => ({ day, currencyCode: 'USD', assets, liabilities: 0 }))
  await page.goto('/')
  const change = page.getByText('−$549.68 since Nov 7, 2026')
  await expect(change).toHaveAttribute('style', /color-text-error/)
  await testInfo.attach('home net worth falling desktop', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
})

test('with one day recorded, home says tracking has started', async ({ page, api }, testInfo) => {
  api['/api/networth/history'] = [{ day: '2026-12-07', currencyCode: 'USD', assets: 2450.32, liabilities: 0 }]
  await page.goto('/')
  await expect(page.getByText(/Tracking started/)).toBeVisible()
  await expect(page.getByRole('img', { name: /Net worth since/ })).toHaveCount(0)
  await testInfo.attach('home net worth tracking started desktop', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
})

test('home still works when the net worth history cannot load', async ({ page, api }) => {
  delete api['/api/networth/history'] // unmocked: the fixture answers 404
  await page.goto('/')
  await expect(page.getByText('$2,450.32').first()).toBeVisible()
  await expect(page.getByText(/Tracking started|since/)).toHaveCount(0)
  await expect(page.getByText(/could not|try again|no mock/i)).toHaveCount(0) // no error banner for an optional extra
})

test('a budget with no closed periods yet explains why the history is empty', async ({ page, api }, testInfo) => {
  api['/api/budgets/b1/history'] = []
  await page.goto('/budget')
  await expect(page.getByText('Past periods appear here once a period closes.')).toBeVisible()
  await testInfo.attach('budget history empty desktop', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
})

test('budget history failing does not hide the budget', async ({ page, api }) => {
  delete api['/api/budgets/b1/history']
  await page.goto('/budget')
  await expect(page.getByText('Past periods could not be loaded.')).toBeVisible()
  await expect(page.getByText('Spending limit')).toBeVisible()
})
