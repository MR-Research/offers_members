# Spec 04 — Integration tests (Node built-in test runner)

Authoritative contract for sub-agent **SA-4**. File ownership: you may ONLY create files under
`tests/integration/`. Do NOT modify any existing file, do NOT run `npm install`, do NOT run git
commands. Do NOT delete or move anything else.

Use Node's built-in test runner: `import test from 'node:test'` and `import assert from 'node:assert/strict'`.
The repo is ESM (`"type": "module"`). The suite is executed with `node --test tests/integration/`
from the repo root (package.json script `test:integration`).

Imports available (defined by other work packages — import them by these exact relative paths
from `tests/integration/`):
- `../../lib/data/mockData.js` — mock backend: `findOffers`, `findMember`, `findLocations`,
  `findProductDetails`, `findProductImages` (contract: docs/specs/02-mock-data-layer.md §2)
- `../../lib/data/prismaData.js` — Prisma/SQLite backend, same signatures
  (contract: docs/specs/03-prisma-data-layer.md). NOTE: this file is created by the main agent
  AFTER the sub-agents finish; your test file must import it lazily and SKIP (not fail) that one
  test file's prisma tests when the module is not present yet, so the suite stays green either way.
- `../../lib/data/index.js` — facade selecting the backend via `DATA_SOURCE`
  (same note: import lazily; skip-dependent tests if absent).

Expected sample data (contract: docs/specs/02-mock-data-layer.md §1): members 5550001 (Alice),
5550002 (Carlos), 5550003 (Marta); stores 1001/1002/1003; 16 products (P016 inactive); 15
images; offers: Alice 23 (10 @1001, 7 @1002, 6 @1003), Carlos 12 (all @1001), Marta 4 (@1002);
total 39.

## `tests/integration/mockData.test.js` (must run and PASS on its own)

Subtests (use `node:test` subtests or separate `test()` blocks):
1. Raw JSON files load and contain the contract row counts: members 3, locations 3, products 16,
   images 15, offers 39.
2. Every offer row has ONLY the keys `Cve_Compa_ia, Cve_Sucursal, Cve_Producto,
   Cve_Presentacion, NoTarjeta, Porc_Descuento, Precio_Oferta, Precio_Normal` and
   `Precio_Oferta < Precio_Normal`.
3. `findOffers({ memberId: '5550001' })` → 23 rows; with `sucursales: [1001]` → 10; with
   `sucursales: [1002]` → 7; with `sucursales: [1003]` → 6.
4. `findOffers({ memberId: '5550002' })` → 12 (all `Cve_Sucursal === 1001`);
   `findOffers({ memberId: '5550003' })` → 4 (all `Cve_Sucursal === 1002`);
   `findOffers({ memberId: '9999999' })` → `[]`.
5. `findMember({ memberId: '5550001' })` → object with `Nombre === 'Alice'` and
   `Cve_Cliente === 'C0001'`; `findMember({ memberId: '9999999' })` → `null`.
6. `findLocations({ sucursales: [1003, 1001, 1002] })` → 3 rows sorted ascending:
   1001, 1002, 1003 (order of input must not matter).
7. `findProductDetails({ productos: ['P001' … 'P016'] all 16 })` → exactly 15 rows, none with
   `Cve_Producto === 'P016'`, all with `status === 'AC'`.
8. `findProductImages({ productos: ['P001', 'P016'] })` → 1 row, deep-equal to
   `{ Cve_producto: 'P001', URL_Imagen: 'localhost:4100/images/prod-001.svg' }`.
9. Determinism: calling `findOffers({ memberId: '5550001' })` twice returns deep-equal arrays;
   the first returned row has `Cve_Sucursal === 1001`.

## `tests/integration/prismaData.test.js` (parity: SQLite/Prisma backend behaves like mock)

Setup (top-level `before` hook of the file):
- `import { mkdtempSync, rmSync, existsSync } from 'node:fs'`, `os.tmpdir()`.
- Create a unique temp dir `sa4-prisma-<pid>-<random>`; `dbFile = <dir>/test.db`.
- Resolve the repo root from this file (`new URL('../../', import.meta.url)` → path).
- Run `npx prisma db push --skip-generate` with env `DATABASE_URL: 'file:' + dbFile` and
  `cwd: <repoRoot>`; must succeed.
- Run `node prisma/seed.js` with env `DATABASE_URL: 'file:' + dbFile` and
  `MOCK_DATA_DIR: <repoRoot>/mock-data`; must succeed.
- Then lazily `await import('../../lib/data/prismaData.js')`. If the import fails (module not
  created yet while sub-agents run in parallel), `t.skip('prismaData.js not present yet')` for
  every prisma subtest — the file must still EXIT 0 in that state.
- Teardown: `await close()` if available, `rmSync(dir, { recursive: true, force: true })`.

Subtests (all with the temp `DATABASE_URL` in env — set `process.env.DATABASE_URL` BEFORE the
lazy import of the backend module, because the PrismaClient is constructed at module load):
1. `findOffers({ memberId: '5550001' })` → 23 rows (parity with mock test 3).
2. `findOffers({ memberId: '5550001', sucursales: [1002] })` → 7.
3. `findMember({ memberId: '5550001' })` → `Nombre === 'Alice'`; unknown → `null`.
4. `findLocations({ sucursales: [1001, 1002, 1003] })` → 3 rows, `Cve_Sucursal` sorted ascending.
5. `findProductDetails({ productos: [all 16] })` → 15 rows, P016 excluded.
6. `findProductImages({ productos: ['P001', 'P016'] })` → 1 row
   `{ Cve_producto: 'P001', URL_Imagen: 'localhost:4100/images/prod-001.svg' }`.
7. Numbers are plain: for the first returned offer row,
   `typeof Porc_Descuento === 'number'`, `typeof Precio_Oferta === 'number'`,
   `typeof Precio_Normal === 'number'` (no `decimal.Decimal` instances).

Use generous timeouts (`test({ timeout: 120_000 })`) for the prisma file (db push + seed spawn
child processes).

## `tests/integration/server.test.js` (end-to-end over HTTP)

Guard: if `dist/` (the Astro build output) does not exist, skip the whole file with
`t.skip('dist/ not built yet — run npm run build')` and exit 0.

Setup:
- Temp dir for a SQLite file (like the prisma file) — create `<dir>/itest.db`, run
  `npx prisma db push --skip-generate` + `node prisma/seed.js` (envs as in the prisma file, but
  pointing to THIS dir). Do this BEFORE spawning any server.
- Spawn `node server.js` from the repo root twice:
  - child A: env `{ NODE_ENV: 'production', PORT_PROD: '4199', DATA_SOURCE: 'mock' }`
  - child B: env `{ NODE_ENV: 'production', PORT_PROD: '4198', DATA_SOURCE: 'prisma',
    DATABASE_URL: 'file:' + dbFile }`
  - Wait for each to be ready by polling `http://127.0.0.1:<port>/` until it answers (timeout
    30 s), or on the "Server is running on port" stdout line.
Teardown: kill both children (SIGTERM, then SIGKILL if still alive), remove the temp dir.

Subtests (run against BOTH children, parameterized over {name, url}):
1. `GET /memberID/5550001` → status 200.
2. The HTML body contains `Bienvenido! Alice` (server-side rendered welcome widget).
3. The HTML body contains `Bebida Cola 355 ml` (product data is embedded in the SSR output).
4. `GET /memberID/9999999` → status 404 (invalid card rewrites to the 404 page).
5. `GET /memberID/5550002` → status 200 and body contains `Carlos`.

Overall file timeout: 240 s (spawning + building-free server starts are fast, but be generous).
