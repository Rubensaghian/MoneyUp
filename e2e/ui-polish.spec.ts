import { test, expect } from './fixtures'
import { sampleApi } from './sampleData'

// Sample data under a frozen clock. Each test also attaches a screenshot to the HTML report.
const sizes = { desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } }

test.beforeEach(async ({ page, api, signedIn }) => {
  void signedIn
  Object.assign(api, sampleApi)
  await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'))
})

for (const [size, viewport] of Object.entries(sizes)) {
  test(`cash flow month detail is newest first ${size}`, async ({ page, api }, testInfo) => {
    // Both lists arrive out of date order: money in 12-01, 12-04 and money out 12-03, 12-02, 12-05.
    const detail = sampleApi['/api/cashflow/2026-12'] as { moneyIn: object[] }
    api['/api/cashflow/2026-12'] = { ...detail, moneyIn: [...detail.moneyIn,
      { id: 'm2', accountName: 'Everyday Checking', merchantName: 'Refund', date: '2026-12-04', amount: 40, category: 'INCOME' }] }
    await page.setViewportSize(viewport)
    await page.goto('/cashflow')
    await page.getByRole('button', { name: /See transactions for December 2026/ }).click()
    await expect(page.getByText('City Power')).toBeVisible()
    const rows = await page.getByRole('row').filter({ hasText: /Dec \d+, 2026/ }).allInnerTexts()
    // Money in table first, then money out: each newest first.
    expect(rows.map(row => Number(/Dec (\d+), 2026/.exec(row)![1]))).toEqual([4, 1, 5, 3, 2])
    await testInfo.attach(`cashflow detail ${size}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
  })
}

test('negative net is red, money in is green, money out is neutral', async ({ page, api }, testInfo) => {
  // November: in 2000, out 2750 => net -750.
  api['/api/cashflow'] = [{
    currencyCode: 'USD',
    months: [['2026-10', 3000, 2400], ['2026-11', 2000, 2750], ['2026-12', 2100, 920]].map(([month, moneyIn, moneyOut]) => ({ month, moneyIn, moneyOut })),
    spendingByCategory: [],
  }]
  await page.goto('/cashflow')
  await expect(page.getByText('-$750')).toHaveAttribute('style', /color-text-error/)
  await expect(page.getByText('+$1,180').first()).toHaveAttribute('style', /color-text-success/)
  await expect(page.getByText('$2,100').first()).toHaveAttribute('style', /color-text-success/) // money in column
  await expect(page.getByText('$920').first()).not.toHaveAttribute('style', /color-text/) // money out column
  await testInfo.attach('cashflow colours desktop', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
})

test('clicking a chart bar opens that month', async ({ page }) => {
  await page.goto('/cashflow')
  // The chart is aria-hidden (the table has the accessible buttons), so it can only be reached by its title.
  await page.locator('[title="In $2,100"]').click()
  await expect(page.getByRole('heading', { name: 'December 2026' })).toBeVisible()
})

for (const [size, viewport] of Object.entries(sizes)) {
  test(`budget shows pace and days left ${size}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport)
    await page.goto('/budget')
    await expect(page.getByText('Ahead of pace')).toBeVisible()
    await expect(page.getByText(/\d+ days left/)).toBeVisible()
    await page.waitForLoadState('networkidle')
    await testInfo.attach(`budget ${size}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
  })
}

test('deleting a budget shows a dismissible confirmation', async ({ page }, testInfo) => {
  await page.goto('/budget')
  await page.getByRole('button', { name: 'Delete budget' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete budget' }).click()
  await expect(page.getByText('Monthly spending deleted.')).toBeVisible()
  await testInfo.attach('budget deleted desktop', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
  await page.getByRole('button', { name: /dismiss/i }).click()
  await expect(page.getByText('Monthly spending deleted.')).toHaveCount(0)
})

test('home budget card links to budgets, income is green', async ({ page }, testInfo) => {
  await page.goto('/')
  await expect(page.getByText('+$2,100.00')).toHaveAttribute('style', /color-text-success/)
  await testInfo.attach('home desktop', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
  await page.getByRole('link', { name: /Monthly spending/ }).click()
  await expect(page).toHaveURL(/\/budget\?id=b1$/)
})

test('home budget card opens that budget, not the default', async ({ page, api }) => {
  const budget = (sampleApi['/api/budgets'] as Record<string, unknown>[])[0]
  const dining = { ...budget, id: 'b2', name: 'Dining out', amount: 400, spent: 100, remaining: 300, isDefault: false }
  api['/api/budgets'] = [budget, dining]
  api['/api/budgets/b2'] = { budget: dining, transactions: [] }
  await page.goto('/')
  await page.getByRole('link', { name: /Dining out/ }).click()
  await expect(page).toHaveURL(/\/budget\?id=b2$/)
  await expect(page.getByRole('heading', { level: 2, name: 'Dining out' })).toBeVisible()
})

// Budget b1 is 1500 over Dec 1-31; on Dec 7 about 23% of the month has passed.
for (const [spent, badge] of [[150, 'On track'], [1600, 'Over budget']] as const) {
  test(`budget pace badge: ${badge}`, async ({ page, api }) => {
    const budget = { ...(sampleApi['/api/budgets'] as Record<string, unknown>[])[0], spent, remaining: 1500 - spent }
    api['/api/budgets'] = [budget]
    api['/api/budgets/b1'] = { budget, transactions: [] }
    await page.goto('/budget')
    await expect(page.getByText(badge, { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Ahead of pace')).toHaveCount(0)
  })
}

test('home budgets stay above the fold with many accounts', async ({ page, api }, testInfo) => {
  // 5 credit cards + checking + savings, like a real wallet.
  const card = (i: number) => ({ id: `c${i}`, name: `Credit card ${i + 1}`, officialName: null, mask: `100${i}`, type: 'credit', subtype: 'credit card', currentBalance: 120 * (i + 1), availableBalance: null, currencyCode: 'USD' })
  const bank = (id: string, name: string, subtype: string, balance: number) => ({ id, name, officialName: null, mask: id, type: 'depository', subtype, currentBalance: balance, availableBalance: balance, currencyCode: 'USD' })
  const accounts = [...[0, 1, 2, 3, 4].map(card), bank('a1', 'Everyday Checking', 'checking', 2450.32), bank('a2', 'Savings', 'savings', 9000)]
  api['/api/accounts'] = [{ id: 'c1', institutionName: 'Sample Bank', accountsLastFetchedAt: '2026-12-07T12:00:00Z', accounts }]
  await page.setViewportSize(sizes.desktop)
  await page.goto('/')
  const heading = page.getByRole('heading', { level: 2, name: 'Budgets' })
  await expect(heading).toBeVisible()
  await page.waitForLoadState('networkidle')
  const box = (await heading.boundingBox())!
  expect(box.y + box.height).toBeLessThan(sizes.desktop.height) // visible without scrolling
  await testInfo.attach('home many accounts desktop', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
})

test('cash flow does not list empty months before the first activity', async ({ page, api }) => {
  api['/api/cashflow'] = [{ currencyCode: 'USD', spendingByCategory: [],
    months: [['2026-09', 0, 0], ['2026-10', 0, 0], ['2026-11', 3100, 2750], ['2026-12', 2100, 920]]
      .map(([month, moneyIn, moneyOut]) => ({ month, moneyIn, moneyOut })) }]
  await page.goto('/cashflow')
  await expect(page.getByRole('button', { name: /See transactions for November 2026/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /See transactions for (September|October) 2026/ })).toHaveCount(0)
})

test('transactions money in is green', async ({ page }, testInfo) => {
  await page.goto('/transactions')
  await expect(page.getByText('+$2,100.00')).toHaveAttribute('style', /color-text-success/)
  await testInfo.attach('transactions desktop', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
})
