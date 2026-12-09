import { test, expect } from './fixtures'

test('signed-out visitors see the landing page with legal links', async ({ page }) => {
  await page.route(url => url.pathname === '/api/me', route => route.fulfill({ status: 401, json: {} }))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Know where your money goes', level: 1 })).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'Sign up' })).toBeVisible()
  await page.getByRole('link', { name: 'Privacy Policy' }).click()
  await expect(page).toHaveURL(/\/privacy$/)
  await expect(page.getByRole('heading', { name: 'Privacy Policy', level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Terms of Service' }).click()
  await expect(page.getByRole('heading', { name: 'Terms of Service', level: 1 })).toBeVisible()
})

test('sign-up links the terms and privacy policy', async ({ page }) => {
  await page.route(url => url.pathname === '/api/me', route => route.fulfill({ status: 401, json: {} }))
  await page.goto('/signup')
  await expect(page.getByText(/By signing up you agree/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Terms of Service' }).first()).toHaveAttribute('href', '/terms')
})

test('signed-in users still get the dashboard at /', async ({ page, signedIn }) => {
  void signedIn
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Know where your money goes' })).toHaveCount(0)
})
