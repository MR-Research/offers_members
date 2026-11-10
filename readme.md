# Ofertas — Member Offers Web Platform

**Ofertas** is a full-stack, server-side-rendered (SSR) web application that shows each loyalty-program member a personalized catalog of product offers (discounts and prices) available at the stores they can shop in.

A member opens `/memberID/<card number>` and gets, in a single page load:

- a **welcome bar** with their name and current store,
- a **product grid** of the offers assigned to their card at that store (photo, product name, regular price struck through, discounted price, discount %),
- a **store switcher**, a **search box** and **pagination**,
- all of it rendered on the server and enhanced client-side with React — no client-side data fetching, no exposed JSON API.

The project ships with a complete, self-contained sample dataset and a **dual data layer**: it can run on plain JSON mock data with **no database at all**, or on a real **SQLite database through the Prisma ORM** — same code, switched with one environment variable. Both backends are covered by automated integration tests and browser-level end-to-end tests.

## Table of contents

- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Repository structure](#repository-structure)
- [Data model](#data-model)
- [Sample dataset](#sample-dataset)
- [Configuration](#configuration)
- [Getting started](#getting-started)
- [Testing](#testing)
- [npm scripts](#npm-scripts)
- [Operations notes](#operations-notes)
- [License](#license)

## Screenshots

All screenshots below were captured automatically from the running application by [`scripts/capture-readme-screenshots.mjs`](scripts/capture-readme-screenshots.mjs) (`npm run screenshots`). The first five use the default **mock** data source; the last one is the identical page served from the **SQLite/Prisma** data source.

**Member page** — welcome card (member name + current store) and the first page of Alice's offer grid at her default store (*Sucursal Centro*, 10 of her 23 offers):

![Member page: welcome widget and product grid](docs/screenshots/01-welcome-member.png)

**Store switching** — selecting *Sucursal Norte* from the TopBar dropdown instantly re-filters the grid (7 offers) and updates the welcome card:

![Store switch via the TopBar dropdown](docs/screenshots/02-store-switch.png)

**Search** — typing `Cola` and pressing *Buscar* filters the grid down to matching products (1 result):

![Search box filtering the product grid](docs/screenshots/03-search-filter.png)

**Pagination** — Carlos has 12 offers; the grid shows 10 per page and the bottom bar paginates (page 2 shown, with the result-count badge):

![Product grid pagination (page 2 of 2)](docs/screenshots/04-pagination.png)

**404 page** — an unknown card number is rewritten to the 404 route and rendered server-side:

![404 page for an unknown member](docs/screenshots/05-404-unknown-member.png)

**Mobile layout** — the same page on a 390×844 phone viewport (responsive Bootstrap grid, collapsing navbar):

![Responsive mobile layout](docs/screenshots/06-mobile-responsive.png)

**Prisma/SQLite mode** — the exact same member page served with `DATA_SOURCE=prisma` from a seeded SQLite database; the UI is identical because both data backends implement one shared contract:

![Same page served from the SQLite database (Prisma ORM)](docs/screenshots/07-prisma-sqlite.png)

## Tech stack

| Layer | Technology | Role |
|---|---|---|
| Web server | **Node.js ≥ 22** + **Express 5** | Entry point for all HTTP requests; serves the Astro app and the static client build |
| SSR framework | **Astro 5** (`@astrojs/node` adapter, server mode) | Renders pages on the server; ships a self-contained `dist/` (no Node server framework of its own needed at runtime) |
| UI framework | **React 19** (`@astrojs/react` v4) | Interactive "islands" (top bar, welcome card, product grid, bottom bar) inside otherwise-static pages |
| Component library | **React Bootstrap 5** (+ `astro-bootstrap`, `@popperjs/core`) | Responsive layout, cards, navbar, dropdown, form, pagination, badges |
| Client state | **nanostores** (+ `@nanostores/react`) | Tiny observable stores shared between the React islands (current store, selected products, filter, pagination) |
| ORM / database | **Prisma 6** with **SQLite** | `DATA_SOURCE=prisma` mode: relational storage for the catalog |
| Mock data | Plain **JSON** files + a small loader module | `DATA_SOURCE=mock` mode (default): the app runs with no database |
| Tests | **node:test** (integration) + **Playwright** (E2E, HTML report with screenshots & traces) | Automated verification of both data backends and the rendered UI |
| Styling | **Sass** (Astro CSS), Bootstrap CSS | Page theming |
| Packaging helpers | `dotenv`, `cors`, `cross-env`, `patch-package` | Env config, CORS, cross-platform scripts, local patch for a dependency |

## Architecture

```
Browser
  │  GET /memberID/5550001
  ▼
Express (server.js)                                   ┌──────────────────────────────┐
  ├─ express.static → dist/client/  (JS, CSS, SVGs)   │  lib/data/index.js           │
  └─ middleware:                                     │  “data backend facade”        │
        1. parse URL → memberID/<card>                │   DATA_SOURCE=mock | prisma   │
        2. getData(card) ───────────────────────────► │        │                     │
        3. hand `locals` to the Astro SSR handler     │   ┌─────┴──────┐              │
  ▼                                                   │   ▼            ▼              │
Astro (dist/server/entry.mjs)  ── renders ──►         │ mockData.js  prismaData.js  │
  Layout + [id].astro → full HTML page with           │ (JSON files) (SQLite/Prisma) │
  React islands + serialized props                    └──────────────────────────────┘
  ▼
Browser: islands hydrate (client:load)
  TopBar ──sets──► nanostores (currentStore, products, page, filter)
                    ▲ shared module — one instance for all islands
  UserWidget / ProductsGrid / BottomBar ──subscribe──► re-render on change
```

Key design decisions:

1. **Express is the only real server.** Astro's node adapter produces `dist/server/entry.mjs` (an SSR request handler) and `dist/client/` (static assets). `server.js` mounts the static assets and wraps the Astro handler in one middleware that, for `GET /memberID/<digits>`, first fetches the member's data and passes it to Astro as `Astro.locals`.
2. **One data contract, two interchangeable backends.** `lib/data/index.js` exposes five functions — `findOffers`, `findMember`, `findLocations`, `findProductDetails`, `findProductImages` — and delegates to either `mockData.js` (reads `mock-data/*.json`) or `prismaData.js` (queries SQLite through Prisma), selected by the `DATA_SOURCE` environment variable (`mock` is the default). The Astro page and all React components are data-source agnostic; the integration tests assert the two backends return identical, well-formed results.
3. **React islands, not a SPA.** Each interactive region (TopBar, welcome card, product grid, bottom bar) is a separate Astro island that hydrates with its own React root. The islands share state through **nanostores** (a single shared module instance): the TopBar writes the selected store / filtered products / current page when the user interacts, and the grid, bottom bar and welcome card subscribe and re-render.
4. **Everything the page needs is in the HTML.** Because the member's offers, member info, stores, product details and image URLs are embedded as island `props` in the server-rendered HTML, the first paint needs zero additional requests for data, and no internal JSON API is exposed.
5. **Deterministic hydration.** Server and client first renders are kept byte-compatible (store-derived values are computed from props during SSR/hydration and sync from the shared stores only after mount), so React 19 hydration never mismatches. A small `patch-package` patch for `@astrojs/react` (see [Operations notes](#operations-notes)) removes a duplicate `root.render()` call that would otherwise break this.

## Repository structure

```
├── server.js                  Express entry point: static assets + SSR middleware + data fetching
├── schema.prisma              Prisma schema — 5 models, SQLite datasource (env DATABASE_URL)
├── astro.config.mjs           Astro build config (react + node adapters, server mode, output dir)
├── tsconfig.json              TypeScript config for Astro + React
├── package.json               Scripts, dependencies, Prisma seed config
├── playwright.config.ts       E2E config: Chromium, 1 worker, HTML report, auto-started web server
├── .env                       (git-ignored) local configuration — see template in [Configuration](#configuration)
├── .gitignore                 ignores node_modules, .env, dist, .astro, dev.db, Playwright artifacts
├── LICENSE                    GNU GPL v3 (full text) — the license of this project
│
├── prisma/
│   └── seed.js                Seeds SQLite from mock-data/*.json (deleteMany + createMany per table)
│
├── lib/data/
│   ├── index.js               Data backend facade (DATA_SOURCE=mock|prisma)
│   ├── mockData.js            Mock backend: reads/queries mock-data/*.json
│   └── prismaData.js          Prisma backend: same 5 functions, backed by SQLite
│
├── mock-data/                 Self-contained sample dataset (also used to seed the DB)
│   ├── members.json           3 member cards
│   ├── locations.json         3 stores
│   ├── products.json          16 product presentations
│   ├── images.json            15 product image references
│   └── offers.json            39 member–store–product offers
│
├── tools/
│   └── gen-mock-data.mjs      Generator that produced mock-data/ (Faker-based, reproducible)
│
├── src/                       Astro source
│   ├── layouts/Layout.astro   Page shell (head, CSS, slots for the four islands)
│   ├── layouts/Layout.css     Global styles (Sass)
│   ├── pages/index.astro      Home page (landing)
│   ├── pages/404.astro        404 page (server-rendered)
│   ├── pages/memberID/[id].astro   The member offers page (wire: data → islands)
│   ├── components/
│   │   ├── TopBar.jsx         Navbar: brand, store dropdown, search form (React island)
│   │   ├── UserWidget.jsx     "Bienvenido! <name>" card + current store name (React island)
│   │   ├── ProductsGrid.jsx   Offer grid: 10 cards/page, search-filter aware (React island)
│   │   ├── BottomBar.jsx     Result-count badge + pagination controls (React island)
│   │   ├── ProductImage.jsx   Per-card image with graceful fallback placeholder
│   │   ├── Welcome.astro      Static welcome fragment used by the home page
│   │   ├── TosWidget.jsx      (placeholder) terms-of-service modal widget
│   │   ├── stores/dataStore.tsx   Shared nanostores atoms + setters (store, products, filter, page)
│   │   ├── helpers/           Small UI helpers (current store label, dropdown item)
│   │   └── libs/              Astro/React context plumbing
│   └── assets/                Logo, background, "no image" placeholder
│
├── public/images/             Static product images (prod-001.svg … prod-015.svg)
│
├── patches/
│   └── @astrojs+react+4.4.2.patch   Local fix for React 19 hydration (applied via postinstall)
│
├── tests/
│   ├── integration/           node:test suite (31 tests) — no browser needed
│   │   ├── mockData.test.js       mock backend: shapes, filtering, edge cases
│   │   ├── prismaData.test.js     Prisma/SQLite backend against a temp seeded DB
│   │   └── server.test.js         live HTTP tests against mock- and prisma-mode server instances
│   └── e2e/
│       └── member-offers.spec.ts  6 Playwright tests against the real rendered page
│
├── docs/
│   ├── specs/                 5 implementation contracts (schema, mock layer, Prisma layer, tests)
│   └── screenshots/           the images embedded in this readme (regenerable)
│
└── .devcontainer/             VS Code dev container (Node/TypeScript image)
```

Build output (git-ignored): `dist/client/` (static assets) and `dist/server/entry.mjs` (SSR handler) — produced by `npm run build`.

## Data model

`schema.prisma` keeps only the five models needed to render the catalog (SQLite provider, `url = env("DATABASE_URL")`):

| Model | Primary key | Fields | Meaning |
|---|---|---|---|
| `IA_ofertas_clusters` | `(Cve_Compa_ia, Cve_Sucursal, Cve_Producto, Cve_Presentacion, NoTarjeta)` | + `Porc_Descuento`, `Precio_Oferta`, `Precio_Normal` (Float) | One offer: a member card's discount on a product at a store |
| `GR_ClubPrecios` | `(Cve_Compa_ia, Cve_Cliente)` | + `NoTarjeta`, `Nombre`, `A_Paterno`, `A_Materno`, `Genero` (nullable) | A member (club card holder) |
| `GC_Almacenes` | `(Cve_Sucursal)` | + `Descripcion` | A store / branch |
| `IM_Productos_Presentacion` | `(Cve_Producto, Cve_Presentacion)` | + `Descripcion`, `Contenido_Pieza`, `Cantidad_Piezas`, `Factor_Conversion`, `status` | A product presentation |
| `IM_Imagenes_Productos` | `Cve_producto` | + `Descripcion`, `URL_Imagen`, `status` | A product image URL |

The column names mirror the original enterprise (SQL Server) schema so the simplified models stay recognizable against the legacy database.

## Sample dataset

The sample data (in `mock-data/`, and identically seedable into SQLite via `npm run db:seed`) contains:

| Entity | Count | Contents |
|---|---|---|
| Members | 3 | `5550001` Alice García López · `5550002` Carlos Méndez Hernández · `5550003` Marta Ruiz Torres |
| Stores | 3 | `1001` Sucursal Centro · `1002` Sucursal Norte · `1003` Sucursal Sur |
| Products | 16 | Everyday grocery items (cola, orange juice, mineral water, cheese, ham, spaghetti, rice, olive oil, tuna, tomato sauce, …); `P016` is deliberately inactive (`status: "IN"`) and therefore never appears in the catalog |
| Product images | 15 | One SVG per active product, served from `public/images/` |
| Offers | 39 | Alice: 10 (Centro) + 7 (Norte) + 6 (Sur) · Carlos: 12 (Centro) · Marta: 4 (Norte) — discounts of 10–30 %, discounted prices from $11.25 to $71.92 |

Each member's **default store** is the lowest-numbered store where they have offers; that store is preselected when the page loads.

> **Note on image URLs:** the sample image rows use absolute URLs pointing at the *development* origin (`http://localhost:4100/images/…`). If the app is served on another port (e.g. the production port 8080) and nothing listens on 4100, the cards gracefully fall back to the bundled "no image" placeholder. Run the dev server (`npm test`) or regenerate the mock data for a different origin to change that.

## Configuration

The server reads `.env` from the working directory via `dotenv` (the file is git-ignored; a working template):

```ini
# .env
# Port used by `npm test` (development, nodemon). Default: 4100
PORT_DEV=4100

# Port used by `npm start` (production). Default: 8080
PORT_PROD=8080

# Data backend: "mock" (JSON sample data, no database — default) or "prisma" (SQLite)
DATA_SOURCE=mock

# Required for DATA_SOURCE=prisma — SQLite database location
DATABASE_URL="file:./dev.db"
```

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PORT_DEV` | no | `4100` | Listen port in development mode (`NODE_ENV=development`) |
| `PORT_PROD` | no | `8080` | Listen port in production mode (`NODE_ENV=production`) |
| `DATA_SOURCE` | no | `mock` | `mock` = JSON files, no database · `prisma` = SQLite via Prisma |
| `DATABASE_URL` | only for `prisma` | — | SQLite file URL, e.g. `file:./dev.db` |
| `MOCK_DATA_DIR` | no | `<cwd>/mock-data` | Directory of the JSON files (used by the seed script and tests) |

> The legacy SQL Server variables (`SQL_HOST`, `SQL_PORT`, …) from the original enterprise schema are no longer used: the schema targets SQLite and connects through `DATABASE_URL`.

## Getting started

### Prerequisites

- **Node.js ≥ 22** (e.g. via [nvm](https://github.com/nvm-sh/nvm): `nvm install 22`)
- **npm** (bundled with Node)
- For the browser E2E tests only: the Playwright Chromium browser — `npx playwright install chromium` (plus OS dependencies, `npx playwright install-deps chromium`, on Linux)

No database is required for the default mock mode; the Prisma/SQLite mode needs nothing beyond the bundled npm packages (SQLite is an embedded database — no server to install).

### Installation

```bash
git clone <repo-url> && cd <repo>
npm install          # installs dependencies AND applies the local @astrojs/react patch (postinstall)
npm run build        # compiles the Astro/React app into dist/ (required before any run)
```

### Run — mock mode (default, zero setup)

```bash
npm test             # development: nodemon on http://127.0.0.1:4100
# or
npm start            # production: plain node on http://127.0.0.1:8080
```

Then open, e.g.:

- `http://127.0.0.1:4100/memberID/5550001` — Alice (23 offers across 3 stores)
- `http://127.0.0.1:4100/memberID/5550002` — Carlos (12 offers, 2 pages)
- `http://127.0.0.1:4100/memberID/5550003` — Marta (4 offers at Sucursal Norte)
- `http://127.0.0.1:4100/memberID/9999999` — unknown card → 404 page

### Run — Prisma/SQLite mode

```bash
echo 'DATABASE_URL="file:./dev.db"' >> .env
echo 'DATA_SOURCE=prisma'          >> .env
npx prisma db push                  # creates dev.db from schema.prisma
npm run db:seed                     # loads mock-data/*.json into the 5 tables
npm start                           # now serves the same catalog from SQLite
```

The startup log prints the active backend: `Server is running on port 8080 (DATA_SOURCE=prisma)`. Switching back to mock mode is just `DATA_SOURCE=mock` (or removing the variable) — no code changes.

## Testing

The suite has two levels:

### Integration tests — `npm run test:integration` (31 tests)

Plain `node:test` (no test framework dependency), no browser, fast:

| File | What it verifies |
|---|---|
| `tests/integration/mockData.test.js` | The mock backend: every function's result shape, content, filtering by store/search and edge cases (unknown member, inactive product excluded, image fallback data) |
| `tests/integration/prismaData.test.js` | The Prisma backend against a **temporary SQLite database** created and seeded on the fly — the same contract, plus **backend parity**: mock and Prisma results compared field-by-field |
| `tests/integration/server.test.js` | The real HTTP server started as child processes in **both modes** (mock on one port, prisma on another): status codes, HTML content, island props, 404 handling, static asset serving |

### End-to-end tests — `npm run test:e2e` (6 tests)

[Playwright](https://playwright.dev) driving a real Chromium against the built app. The config auto-starts the server (`webServer`, mock mode, port 4100, reuses an already-running instance), runs single-threaded with 10 s assertion / 60 s test timeouts, and produces an **HTML report with a screenshot and an interactive trace for every test**:

1. *shows the welcome widget with member name and default store*
2. *renders the first page of the product grid (10 of the store's offers)*
3. *switches the store from the dropdown*
4. *filters products with the search box*
5. *paginates the product grid*
6. *returns the 404 page for an unknown member*

View the last run's report (screenshots, assertions, console, traces):

```bash
npm run report            # playwright show-report → http://localhost:9323
```

Artifacts live in `playwright-report/` (HTML report) and `test-results/` (per-test screenshots + trace zips); both are git-ignored.

### Regenerating the readme screenshots

```bash
npm run screenshots
```

Runs `scripts/capture-readme-screenshots.mjs`: builds the app if needed, starts the app in mock mode (and a second instance in Prisma mode against a throwaway seeded SQLite DB that is deleted afterwards), drives the seven showcased views with Playwright and writes them to `docs/screenshots/` (the images embedded above).

## npm scripts

| Script | Command | What it does |
|---|---|---|
| `npm test` | `cross-env NODE_ENV=development nodemon server.js` | Dev server (nodemon, auto-restart) on `PORT_DEV` (default 4100) |
| `npm start` | `cross-env NODE_ENV=production node server.js` | Production server on `PORT_PROD` (default 8080) |
| `npm run build` | `astro --config astro.config.mjs build` | Compiles pages/islands/assets into `dist/` — run after any template or component change |
| `npm run db:push` | `prisma db push` | Creates/updates the SQLite database from `schema.prisma` |
| `npm run db:seed` | `node prisma/seed.js` | Seeds the database from `mock-data/*.json` |
| `npm run test:integration` | `node --test tests/integration/` | 31 integration tests (data layers + live HTTP) |
| `npm run test:e2e` | `playwright test` | 6 browser E2E tests (+ HTML report, screenshots, traces) |
| `npm run report` | `playwright show-report` | Opens the last E2E HTML report in the browser |
| `npm run screenshots` | `node scripts/capture-readme-screenshots.mjs` | Regenerates the seven readme screenshots in `docs/screenshots/` |
| `postinstall` | `patch-package` | Applies `patches/@astrojs+react+4.4.2.patch` after every `npm install` |

## Operations notes

- **Reverse proxy (nginx).** The server binds to `127.0.0.1` only, so external access needs a proxy in front, e.g.:

  ```nginx
  server {
      listen 80;
      location / {
          proxy_pass http://127.0.0.1:8080;
          proxy_set_header Host $host;
          proxy_set_header X-Forwarded-For $remote_addr;
      }
  }
  ```

- **Dev container.** `.devcontainer/` provides a ready VS Code container (Node/TypeScript image) for isolated development.
- **Local dependency patch.** `patches/@astrojs+react+4.4.2.patch` removes a `root.render()` call that `@astrojs/react` performs immediately after `hydrateRoot()`. Under React 19 that extra render re-creates the island from scratch and duplicates the server-rendered DOM (visible as doubled navbar/grid content and broken hydration). The patch is applied automatically by the `postinstall` script; if you upgrade `@astrojs/react`, re-validate and regenerate the patch (`npx patch-package @astrojs/react`).
- **Reproducible sample data.** `mock-data/` was generated by `tools/gen-mock-data.mjs` (Faker-based). Re-run it to regenerate the dataset with the same structure.

## License

### Project license

This project (all of the repository's original code: `server.js`, `schema.prisma`, `prisma/`, `lib/`, `mock-data/`, `src/`, `tests/`, `patches/` and the documentation) is distributed under the **GNU General Public License version 3 (GPLv3)**.

The full license text is in the [LICENSE](LICENSE) file. It can also be consulted at <https://www.gnu.org/licenses/gpl-3.0.html>.

#### Disclaimer

In accordance with section 16 of the GPLv3 ("NO PROVIDES ANY WARRANTY"):

> THE PROGRAM IS PROVIDED "AS IS" WITHOUT WARRANTY OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NON INFRINGEMENT. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR ANY OTHER PARTY BE LIABLE TO YOU FOR ANY CONTRACTUAL, DELICTUAL OR OTHER LIABILITY, ARISING OUT OF OR IN CONNECTION WITH THE PROGRAM OR THE USE OR OTHER DEALINGS IN THE PROGRAM, EVEN IF YOU HAVE BEEN ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

When distributing or modifying the program, you assume the responsibility of complying with the terms of the GPLv3 (in particular, sections 5 and 6: license modified versions under the same license and notify users of the changes).

### Node.js dependency licenses

Audit of the dependencies declared in `package.json` (33 packages; versions resolved in `package-lock.json` at the time of this update). The text of each license must be kept along with the corresponding code inside `node_modules/`.

#### MIT (29 packages)

| Package | Version | | Package | Version |
|---------|---------|---|---------|---------|
| `@astrojs/node` | 9.5.5 | | `datatables.net-dt` | 2.3.8 |
| `@astrojs/react` | 4.4.2 | | `datatables.net-fixedheader-bs5` | 4.0.6 |
| `@faker-js/faker` | 9.9.0 | | `datatables.net-plugins` | 2.3.6 |
| `@nanostores/react` | 1.1.0 | | `datatables.net-react` | 1.0.2 |
| `@popperjs/core` | 2.11.8 | | `datatables.net-responsive-bs5` | 3.0.8 |
| `@types/bootstrap` | 5.2.11 | | `datatables.net-scroller-bs5` | 2.4.3 |
| `@types/cors` | 2.8.19 | | `datatables.net-searchpanes-bs5` | 2.3.5 |
| `@types/react` | 19.3.0 | | `decimal.js` | 10.6.0 |
| `@types/react-dom` | 19.3.0 | | `express` | 5.3.0 |
| `astro-bootstrap` | 0.7.2 | | `nanostores` | 1.5.5 |
| `bootstrap` | 5.3.8 | | `patch-package` | 8.0.1 |
| `cors` | 2.8.6 | | `react` | 19.3.1 |
| `cross-env` | 7.0.3 | | `react-bootstrap` | 2.10.10 |
| `datatables.net-bs5` | 2.3.8 | | `react-dom` | 19.3.1 |
| `sass` | 1.108.1 | | | |

Additionally, the transitive dependency `astro` (5.18.2, installed as a peer dependency of `@astrojs/node`/`@astrojs/react`) is also MIT.

#### Apache License 2.0 (3 packages)

| Package | Version |
|---------|---------|
| `@playwright/test` | 1.65.0 |
| `@prisma/client` | 6.19.3 |
| `prisma` | 6.19.3 |

#### BSD-2-Clause (1 package)

| Package | Version |
|---------|---------|
| `dotenv` | 16.6.1 |

#### Compatibility with the GPLv3

The three licenses present in the dependencies — **MIT**, **BSD-2-Clause**, and **Apache-2.0** — are compatible with the **GPLv3**:

- MIT and BSD-2-Clause are permissive licenses: their code can be included in a GPLv3 project (the copyright and license notice must be preserved).
- Apache-2.0 includes an explicit alternate license grant towards the GPLv3 (section 3 of Apache-2.0), so it is also compatible (the GPLv3 requires including the corresponding patent notice).

No dependencies with incompatible licenses were detected (for example, GPL-2.0-only, AGPL-3.0, or proprietary/restrictive copyleft licenses).

> **Note:** this audit covers the *declared* dependencies in `package.json`. The full tree of transitive dependencies is resolved through `package-lock.json`; to regenerate a complete audit, you can use:
> `npm ls --all --parseable` or `npm licenses` (after `npm install`).
>
> **Local patch:** the `patches/` directory contains a small patch applied to `@astrojs/react` (Apache-2.0) via `patch-package` (run in the `postinstall` script of `package.json`). The patch file is part of this project and is subject to the GPLv3; being a derivative of Apache-2.0 code, the combination is lawful as described above.

© David Cantu, Karen Vazquez
