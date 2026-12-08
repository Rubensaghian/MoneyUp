import { test, expect } from './fixtures'

test('signed-out visitors are sent to login', async ({ page }) => {
  await page.route(url => url.pathname === '/api/me', route => route.fulfill({ status: 401, json: {} }))
  await page.goto('/accounts')
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible()
})

test('signed-in user can open accounts', async ({ page, signedIn }) => {
  void signedIn
  await page.goto('/accounts')
  await expect(page.getByRole('heading', { name: 'Accounts', level: 1 })).toBeVisible()
})
