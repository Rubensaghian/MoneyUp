import { test, expect } from './fixtures'
import { sampleApi } from './sampleData'

test('avatar menu opens settings and the theme choice sticks', async ({ page, api, signedIn }) => {
  void signedIn
  Object.assign(api, sampleApi)
  await page.goto('/')
  await page.getByRole('button', { name: 'tester' }).click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
  await expect(page).toHaveURL(/\/settings$/)

  await page.getByRole('combobox', { name: 'Theme' }).click()
  await page.getByRole('option', { name: 'Dark' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})
