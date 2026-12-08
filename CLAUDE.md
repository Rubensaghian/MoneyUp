# MoneyUp frontend

React 19 + Vite + `@astryxdesign/core` components, React Router. Backend is a separate repo (Spring Boot).

## Commands
- `npm run dev` — dev server on :5173 (proxies `/api` to :8080)
- `npm run lint` and `npm run build` — must pass
- `npm run test:e2e` — Playwright; starts the dev server itself, **no backend or credentials needed**

## Adding a feature and testing it
- API calls live in `src/api/*.ts` (all go through `client.ts`; mutations fetch a CSRF token first).
- E2E tests live in `e2e/*.spec.ts` and import `test`/`expect` from `./fixtures`.
- `/api` is mocked in the browser. Use the `signedIn` fixture for logged-in pages; add responses with
  `api['/api/your-endpoint'] = {...}` (path -> JSON). An unmocked endpoint returns 404, so a missing mock fails loudly.
- Write or update a spec for every new page/flow, and run `npm run test:e2e` before opening a PR.
- Every run writes an HTML report with a screenshot per test: `npm run test:e2e:report` opens it (raw PNGs are in `test-results/`). CI uploads it as the `e2e-report` artifact. `npm run test:e2e:ui` is an interactive runner.
- `e2e/screenshots.spec.ts` screenshots every page (desktop + mobile) with sample data from `e2e/sampleData.ts`. A new page needs its path added to `pages` there and its endpoints added to `sampleApi`; the test fails on a crashed page or an error banner.
- Use role/label selectors (`getByRole`, `getByLabel`), not CSS classes.

## Gotchas
- New routes need a matching entry in the backend `SpaRoutes`, or deep links 404 in production.
