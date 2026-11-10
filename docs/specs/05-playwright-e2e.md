# Spec 05 — Playwright E2E tests + HTML report with screenshots

Authoritative contract for sub-agent **SA-3**. File ownership: you may ONLY create
`playwright.config.ts` and files under `tests/e2e/`. Do NOT modify any existing file, do NOT run
`npm install` (all dependencies, including `@playwright/test` and the Chromium browser, are
already installed), do NOT run git commands.

The app under test is the SSR server `server.js` (Express + Astro node middleware). The data is
served by the **mock JSON backend** (`DATA_SOURCE=mock`), dataset contract:
docs/specs/02-mock-data-layer.md §1. Relevant facts:

- Member `5550001` (Alice): 23 offers — 10 in store 1001 "Sucursal Centro" (default store),
  7 in store 1002 "Sucursal Norte", 6 in store 1003 "Sucursal Sur".
- Member `5550002` (Carlos): 12 offers, all in store 1001 (10 on page 1, 2 on page 2).
- Member `5550003` (Marta): 4 offers in store 1002.
- Unknown members (e.g. `9999999`) → server rewrites to the 404 page (text marker
  "Página no encontrada").
- UI (React islands, hydrated on load):
  - Top bar (navbar): brand "Ofertas LGB", a dropdown button titled "Seleccione una sucursal"
    (react-bootstrap `DropdownButton`; its items are buttons with `data-value=<Cve_Sucursal>`),
    and a search form: input `name="searchProducts"` (placeholder "Buscar productos...") +
    submit button "Buscar".
  - Welcome card: `Card.Header` renders `Bienvenido! <Nombre>.`, `Card.Body` shows
    "Conoce las mejores ofertas para ti en la sucursal:" + current store name (initial text
    "Cargando..." until the React island hydrates and sets the store).
  - Product grid: one bootstrap `.card` per product; each card footer contains
    `Descuento: <pct>%`; card body shows the offer price (h5), struck-through normal price and
    the product description. 10 products per page.
  - Bottom bar: "Productos encontrados <badge>" where the badge shows the number of products
    for the current selection, plus bootstrap pagination (Prev `‹`, Next `›`, First `«`,
    Last `»`, page number items; current page is highlighted).
- Product images load from `http://localhost:4100/images/prod-0XX.svg` (dev server port 4100);
  every active product has an image, so on the default page all 10 product images must be
  loaded (no fallback placeholder).

## `playwright.config.ts`

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],
  use: {
    baseURL: 'http://127.0.0.1:4100',
    viewport: { width: 1366, height: 900 },
    screenshot: 'on',   // attach a screenshot to EVERY test → included in the HTML report
    trace: 'on',
  },
  webServer: {
    command: 'node server.js',
    cwd: '.',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT_PROD: '4100',
      DATA_SOURCE: 'mock',
    },
    url: 'http://127.0.0.1:4100/',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
```

(Keep exactly these settings; do not add `video` — screenshots are the report evidence.)

## `tests/e2e/member-offers.spec.ts`

One `describe('Ofertas member page')` with these six `test()` blocks. In every test, after the
final assertion, capture a full-page screenshot and attach it:
`await test.info().attach('<name>', { body: Buffer.from(png), contentType: 'image/png' })`
using `await page.screenshot({ fullPage: true })`. (The config's `screenshot: 'on'` already
attaches the final viewport shot; the explicit full-page attach adds the complete evidence.)

1. **"shows the welcome widget with member name and default store"** —
   `goto('/memberID/5550001')`.
   - Expect a `.card-header` containing `Bienvenido! Alice` to be visible.
   - Expect the welcome card body text to contain `Sucursal Centro`
     (the store name replaces "Cargando..." after hydration — this also proves hydration ran).
   - Attach `welcome`.

2. **"renders the first page of the product grid (10 of the store's offers)"** —
   `goto('/memberID/5550001')`.
   - Wait for the grid to hydrate: expect exactly `10` locators `.card-footer:has-text("Descuento:")`
     (Alice's default store 1001 has 10 offers).
   - Expect `p:has-text("Productos encontrados") .badge` to contain `10`.
   - Expect all 10 product card images to be loaded: for each of the 10 cards assert
     `img.naturalWidth > 0` (or count `img` elements with a complete+http src = 10).
   - Attach `grid-page-1`.

3. **"switches the store from the dropdown"** —
   `goto('/memberID/5550001')`, wait for 10 footers (default store), then:
   - Click `button:has-text("Seleccione una sucursal")` to open the dropdown.
   - Click the menu item `button.dropdown-item[data-value="1002"]` (Sucursal Norte).
   - Expect the badge to become `7` and exactly `7` `.card-footer:has-text("Descuento:")`.
   - Expect the first product card to contain `Bebida Cola 1 L` (P002 is the first offer of
     store 1002 in product order).
   - Expect the welcome card to contain `Sucursal Norte`.
   - Attach `store-switch-norte`.

4. **"filters products with the search box"** —
   `goto('/memberID/5550001')`, wait for 10 footers, then:
   - Click `button:has-text("Seleccione una sucursal")`, then
     `button.dropdown-item[data-value="1002"]`.
   - Wait for `7` footers.
   - Fill `input[name="searchProducts"]` with `Cola`, click `button:has-text("Buscar")`.
   - Expect the badge to become `1` and exactly `1` footer; the remaining card contains
     `Bebida Cola 1 L`.
   - Attach `search-cola`.

5. **"paginates the product grid"** —
   `goto('/memberID/5550002')` (Carlos: 12 offers in store 1001 → 2 pages).
   - Expect the badge `12` and `10` footers on page 1. Attach `pagination-page-1`.
   - Click the pagination Next control (the pagination link containing `›`).
   - Expect `2` footers on page 2 and the first card to contain `Pasta Espagueti 500 g`
     (P011 is the 11th product in order). Attach `pagination-page-2`.

6. **"returns the 404 page for an unknown member"** —
   `goto('/memberID/9999999')`.
   - Expect the response status to be `404`.
   - Expect the page to contain the text `Página no encontrada`.
   - Attach `404-page`.

## Self-verification you MUST perform (and report output)

The dev server code is still being integrated by the main agent, so you cannot run the full suite
yet. Verify instead:
1. `npx playwright test --list` from the repo root — config + spec must parse and list all 6
   tests (this does not start the web server).
2. `npx tsc --noEmit` is NOT required (no tsconfig for tests) — skip TS type-checking; just make
   sure the file is valid TS.
3. Report the test list output.

When the main agent runs the suite later, failing tests will be triaged by the main agent.
