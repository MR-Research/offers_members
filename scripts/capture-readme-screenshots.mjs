// Captures the screenshots embedded in readme.md into docs/screenshots/.
//
// Drives the real application (built with `npm run build`) in both data-source
// modes — mock (JSON, default) and prisma (SQLite via Prisma ORM) — with
// Playwright/Chromium, and saves one screenshot per showcased feature:
//
//   docs/screenshots/01-welcome-member.png     desktop — member page (welcome card + product grid)
//   docs/screenshots/02-store-switch.png       desktop — store switched to "Sucursal Norte" via the TopBar dropdown
//   docs/screenshots/03-search-filter.png      desktop — search box filtered the grid ("Cola")
//   docs/screenshots/04-pagination.png         desktop — grid page 2 (Carlos, 12 offers → 2 on page 2)
//   docs/screenshots/05-404-unknown-member.png desktop — 404 page for an unknown card number
//   docs/screenshots/06-mobile-responsive.png  mobile  (390×844) — member page, responsive layout
//   docs/screenshots/07-prisma-sqlite.png      desktop — identical page served from the SQLite database
//
// Usage: npm run screenshots   (or: node scripts/capture-readme-screenshots.mjs)
//
// The script is fully self-contained: it starts and stops its own server
// instances on private ports and cleans up the temporary SQLite database it
// creates for the Prisma-mode capture.

import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, rmSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'docs', 'screenshots');

const MOCK_PORT = 4201;
const PRISMA_PORT = 4202;
const MOCK_URL = `http://127.0.0.1:${MOCK_PORT}`;
const PRISMA_URL = `http://127.0.0.1:${PRISMA_PORT}`;
const TEMP_DB = join(ROOT, 'prisma', 'screenshots.db');

const DESKTOP = { width: 1366, height: 900 };

/**
 * The mock image URLs are absolute (http://localhost:4100/images/…) and the dev
 * server port is 4100, so the product photos only load when something serves
 * public/ on that port (as the E2E webServer does). Start a tiny static server
 * there when the port is free, so the screenshots show the real product images
 * regardless of which port the app-under-capture runs on.
 */
function startImageServer() {
  const server = createServer((req, res) => {
    try {
      const file = join(ROOT, 'public', req.url.replace(/^\//, ''));
      if (!file.startsWith(join(ROOT, 'public'))) { res.writeHead(403); return res.end(); }
      const data = readFileSync(file);
      const type = file.endsWith('.svg') ? 'image/svg+xml'
               : file.endsWith('.png') ? 'image/png'
               : file.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream';
      res.writeHead(200, { 'content-type': type });
      res.end(data);
    } catch {
      res.writeHead(404); res.end();
    }
  });
  return new Promise((resolvePromise) => {
    server.once('error', () => resolvePromise(null)); // port busy — an app instance may own it
    server.listen(4100, '127.0.0.1', () => {
      log('static image server on port 4100 (serves public/)');
      resolvePromise(server);
    });
  });
}

function log(...args) {
  console.log('[screenshots]', ...args);
}

/** Spawn a child process; resolve when its stdout contains `readyLine`, reject on early exit. */
function startServer({ env, name }) {
  const child = spawn('node', ['server.js'], { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((resolvePromise, rejectPromise) => {
    const timer = setTimeout(() => reject(new Error(`${name}: timed out waiting for readiness`)), 60_000);
    let out = '';
    child.stdout.on('data', (chunk) => {
      out += chunk.toString();
      if (out.includes('Server is running on port')) {
        clearTimeout(timer);
        log(`${name} ready →`, out.trim().split('\n').filter(Boolean).pop());
        resolvePromise(child);
      }
    });
    child.stderr.on('data', (chunk) => process.stderr.write(`[${name}] ${chunk}`));
    child.on('exit', (code) => {
      clearTimeout(timer);
      if (code !== null && code !== 0) reject(new Error(`${name} exited with code ${code}`));
    });
  });
}

async function stopServer(child) {
  if (!child || child.killed) return;
  await new Promise((resolvePromise) => {
    child.once('exit', resolvePromise);
    child.kill('SIGTERM');
    setTimeout(() => {
      child.kill('SIGKILL');
      resolvePromise();
    }, 5_000).unref();
  });
}

function run(cmd, args, env) {
  log('$', cmd, args.join(' '));
  const res = spawnSync(cmd, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'inherit', 'inherit'] });
  if (res.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed with exit code ${res.status}`);
}

const productCards = (page) => page.locator('.card:has(.card-footer:has-text("Descuento:"))');
const welcomeBody = (page) => page.locator('.card.text-center .card-body');
const badge = (page) => page.locator('p:has-text("Productos encontrados") .badge');

async function shot(page, file, label) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.screenshot({ path: join(OUT_DIR, file), fullPage: true });
  log('saved', file, `(${label})`);
}

async function captureMock(browser) {
  // 01 — Welcome page: member name in the welcome card, default store, first grid page.
  {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(`${MOCK_URL}/memberID/5550001`);
    await productCards(page).first().waitFor({ timeout: 30_000 });
    await expectCount(productCards(page), 10);
    await welcomeBody(page).waitFor({ state: 'visible' });
    await page.waitForFunction(
      () => document.querySelector('.card.text-center .card-body')?.textContent.includes('Sucursal Centro'),
      undefined,
      { timeout: 30_000 },
    );
    await shot(page, '01-welcome-member.png', 'Alice @ Sucursal Centro, page 1');
    await page.close();
  }

  // 02 — Store switch: open the TopBar dropdown and select "Sucursal Norte".
  // 03 — Search: from the Norte store, filter the grid with "Cola".
  {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(`${MOCK_URL}/memberID/5550001`);
    await productCards(page).first().waitFor({ timeout: 30_000 });
    await expectCount(productCards(page), 10);

    await page.locator('button:has-text("Seleccione una sucursal")').click();
    await page.locator('button.dropdown-item[data-value="1002"]').click();
    await expectCount(productCards(page), 7);
    await page.waitForFunction(
      () => document.querySelector('.card.text-center .card-body')?.textContent.includes('Sucursal Norte'),
      undefined,
      { timeout: 30_000 },
    );
    await shot(page, '02-store-switch.png', 'store switched to Sucursal Norte (7 offers)');

    await page.fill('input[name="searchProducts"]', 'Cola');
    await page.locator('button:has-text("Buscar")').click();
    await expectCount(productCards(page), 1);
    await shot(page, '03-search-filter.png', 'search "Cola" → 1 result');
    await page.close();
  }

  // 04 — Pagination: Carlos (5550002) has 12 offers in his default store → page 2 holds 2.
  {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(`${MOCK_URL}/memberID/5550002`);
    await expectCount(productCards(page), 10);
    await badge(page).waitFor({ state: 'visible' });
    await page.locator('a.pagination-link:has-text("›"), .pagination a:has-text("›"), nav[role="navigation"] a:has-text("›")').first().click();
    await expectCount(productCards(page), 2);
    await shot(page, '04-pagination.png', 'Carlos, grid page 2 (2 of 12 offers)');
    await page.close();
  }

  // 05 — 404 page for an unknown card number.
  {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(`${MOCK_URL}/memberID/9999999`);
    await page.locator('text=Página no encontrada').first().waitFor({ timeout: 15_000 });
    await shot(page, '05-404-unknown-member.png', '404 page');
    await page.close();
  }

  // 06 — Mobile viewport (390×844) for the responsive layout.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto(`${MOCK_URL}/memberID/5550003`);
    await productCards(page).first().waitFor({ timeout: 30_000 });
    await page.waitForFunction(
      () => document.querySelector('.card.text-center .card-body')?.textContent.includes('Sucursal'),
      undefined,
      { timeout: 30_000 },
    );
    await shot(page, '06-mobile-responsive.png', 'Marta, mobile layout');
    await context.close();
  }
}

/** Poll until the locator's count equals `n`. */
async function expectCount(locator, n) {
  await locator.first().waitFor({ timeout: 30_000 });
  const deadline = Date.now() + 30_000;
  for (;;) {
    if ((await locator.count()) === n) return;
    if (Date.now() > deadline) throw new Error(`expected ${n} product cards, got ${await locator.count()}`);
    await new Promise((r) => setTimeout(r, 500));
  }
}

async function prepareTempSqlite() {
  rmSync(TEMP_DB, { force: true });
  rmSync(`${TEMP_DB}-journal`, { force: true });
  const env = { DATABASE_URL: `file:${TEMP_DB}` };
  run('npx', ['prisma', 'db', 'push', '--skip-generate'], env);
  run('node', ['prisma/seed.js'], env);
}

async function capturePrisma(browser) {
  const page = await browser.newPage({ viewport: DESKTOP });
  await page.goto(`${PRISMA_URL}/memberID/5550001`);
  await productCards(page).first().waitFor({ timeout: 30_000 });
  await expectCount(productCards(page), 10);
  await page.waitForFunction(
    () => document.querySelector('.card.text-center .card-body')?.textContent.includes('Sucursal Centro'),
    undefined,
    { timeout: 30_000 },
  );
  await shot(page, '07-prisma-sqlite.png', 'same page served from the SQLite database (DATA_SOURCE=prisma)');
  await page.close();
}

async function main() {
  const { existsSync } = await import('node:fs');
  if (!existsSync(join(ROOT, 'dist', 'server', 'entry.mjs'))) {
    log('dist/ build not found — running `npm run build` first');
    run('npm', ['run', 'build']);
  }
  mkdirSync(OUT_DIR, { recursive: true });

  const imageServer = await startImageServer();

  log('launching chromium');
  const browser = await chromium.launch();

  let mockServer;
  let prismaServer;
  try {
    log('starting mock-mode server (DATA_SOURCE=mock) on port', MOCK_PORT);
    mockServer = await startServer({ name: 'mock-server', env: { NODE_ENV: 'production', PORT_PROD: String(MOCK_PORT), DATA_SOURCE: 'mock' } });
    await captureMock(browser);
    await stopServer(mockServer);
    mockServer = null;

    log('preparing a temporary SQLite database for the Prisma-mode capture');
    prepareTempSqlite();
    log('starting prisma-mode server (DATA_SOURCE=prisma) on port', PRISMA_PORT);
    prismaServer = await startServer({
      name: 'prisma-server',
      env: { NODE_ENV: 'production', PORT_PROD: String(PRISMA_PORT), DATA_SOURCE: 'prisma', DATABASE_URL: `file:${TEMP_DB}` },
    });
    await capturePrisma(browser);
  } finally {
    await stopServer(mockServer);
    await stopServer(prismaServer);
    await browser.close();
    if (imageServer) await new Promise((r) => imageServer.close(r));
    rmSync(TEMP_DB, { force: true });
    rmSync(`${TEMP_DB}-journal`, { force: true });
  }

  log('done — all screenshots saved in docs/screenshots/');
}

main().catch((err) => {
  console.error('[screenshots] FAILED:', err);
  process.exit(1);
});
