import { test as base, expect } from '@playwright/test'

// Every /api call is fulfilled here; unmocked ones return 404 so a new feature's missing mock fails loudly.
// Add per-test overrides with `api['/api/accounts'] = [...]` (path -> JSON body).
export const test = base.extend<{ api: Record<string, unknown>; signedIn: void }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires destructuring here
  api: [async ({}, use) => use({}), { box: true }],
  signedIn: [async ({ page, api }, use) => {
    const defaults: Record<string, unknown> = {
      '/api/me': { username: 'tester' },
      '/api/auth/csrf': { headerName: 'X-CSRF-TOKEN', token: 't' },
      '/api/accounts': [],
    }
    // Match the path prefix, not a glob: Vite also serves source files under /src/api/.
    await page.route(url => url.pathname.startsWith('/api/'), route => {
      const { pathname } = new URL(route.request().url())
      const body = { ...defaults, ...api }[pathname]
      return body === undefined ? route.fulfill({ status: 404, json: { message: `No mock for ${pathname}` } }) : route.fulfill({ json: body })
    })
    await use()
  }, { auto: false }],
})

export { expect }
