import { test, expect } from './fixtures'
import { sampleApi } from './sampleData'

// Home in the states that matter: normal, budgets needing attention, brand new user, one endpoint down.
const budgets = sampleApi['/api/budgets'] as Record<string, unknown>[]
const states: Record<string, Record<string, unknown>> = {
  normal: sampleApi,
  attention: { ...sampleApi, '/api/budgets': [
    ...budgets,
    { ...budgets[0], id: 'b2', name: 'Dining out', amount: 400, spent: 372, remaining: 28, isDefault: false },
    { ...budgets[0], id: 'b3', name: 'Subscriptions', amount: 60, spent: 78.4, remaining: -18.4, isDefault: false },
  ] },
  'first-run': { ...sampleApi, '/api/accounts': [], '/api/budgets': [], '/api/transactions': [] },
  // /api/transactions is left unmocked, so it 404s while everything else loads.
  'partial-failure': Object.fromEntries(Object.entries(sampleApi).filter(([path]) => path !== '/api/transactions')),
}
const sizes = { desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } }

for (const [name, data] of Object.entries(states)) {
  for (const [size, viewport] of Object.entries(sizes)) {
    test(`home ${name} ${size}`, async ({ page, api, signedIn }, testInfo) => {
      void signedIn
      Object.assign(api, data)
      await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'))
      await page.setViewportSize(viewport)
      await page.goto('/')
      await page.getByRole('heading', { level: 1, name: 'Home' }).waitFor()
      await page.waitForLoadState('networkidle')
      if (name === 'attention') await expect(page.getByText('Subscriptions is over budget by $18.40')).toBeVisible()
      if (name === 'first-run') await expect(page.getByRole('heading', { name: 'Get started' })).toBeVisible()
      if (name === 'partial-failure') {
        await expect(page.getByText(/No mock for/)).toBeVisible()
        await expect(page.getByText('Everyday Checking').first()).toBeVisible() // the rest of the page still renders
      }
      await testInfo.attach(`home ${name} ${size}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
    })
  }
}
