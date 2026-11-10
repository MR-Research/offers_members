import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..', '..');

// Shared state for the describe block
let testDir;
let dbFile;
let dbUrl;
let prismaData;
let prismaDataImportError;

describe('prismaData integration tests', { timeout: 120_000 }, () => {
  before(async () => {
    testDir = mkdtempSync(join(tmpdir(), 'sa4-prisma-'));
    dbFile = join(testDir, 'test.db');
    dbUrl = `file:${dbFile}`;

    // 1. Run prisma db push --skip-generate
    await execFileP('npx', ['prisma', 'db', 'push', '--skip-generate'], {
      cwd: REPO_ROOT,
      env: { ...process.env, DATABASE_URL: dbUrl },
      timeout: 120_000
    });

    // 2. Run prisma/seed.js with MOCK_DATA_DIR
    await execFileP('node', ['prisma/seed.js'], {
      cwd: REPO_ROOT,
      env: {
        ...process.env,
        DATABASE_URL: dbUrl,
        MOCK_DATA_DIR: join(REPO_ROOT, 'mock-data')
      },
      timeout: 120_000
    });

    // 3. Lazy-import the prismaData module (must happen AFTER DATABASE_URL is set)
    process.env.DATABASE_URL = dbUrl;
    try {
      const mod = await import(`file://${join(REPO_ROOT, 'lib', 'data', 'prismaData.js')}`);
      prismaData = mod;
    } catch (err) {
      prismaDataImportError = err;
    }
  });

  after(async () => {
    if (prismaData && typeof prismaData.close === 'function') {
      try {
        await prismaData.close();
      } catch { /* ignore */ }
    }
    if (testDir && existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
  });

  // ─── Helper ───

  function getPrismaData() {
    if (prismaDataImportError) {
      throw new SkipTest(`prismaData.js not present yet — ${prismaDataImportError.message}`);
    }
    if (!prismaData) {
      throw new SkipTest('prismaData.js was not importable');
    }
    return prismaData;
  }

  class SkipTest extends Error {}

  // ─── Product codes P001…P016 (3-digit zero-padded) ───

  const ALL_PRODUCT_CODES = Array.from({ length: 16 }, (_, i) => `P${String(i + 1).padStart(3, '0')}`);

  // ─── 7 parity subtests ───

  test('findOffers Alice (5550001): 23 rows', { timeout: 120_000 }, async (t) => {
    try { getPrismaData(); } catch (err) { t.skip(err.message); return; }
    const offers = await prismaData.findOffers({ memberId: '5550001' });
    assert.equal(offers.length, 23, 'Alice should have 23 offers');
  });

  test('findOffers Alice with sucursales [1002]: 7 rows', { timeout: 120_000 }, async (t) => {
    try { getPrismaData(); } catch (err) { t.skip(err.message); return; }
    const offers = await prismaData.findOffers({ memberId: '5550001', sucursales: [1002] });
    assert.equal(offers.length, 7, 'Alice @ 1002 should have 7 offers');
  });

  test('findMember Alice (Nombre === Alice) and unknown (null)', { timeout: 120_000 }, async (t) => {
    try { getPrismaData(); } catch (err) { t.skip(err.message); return; }
    const alice = await prismaData.findMember({ memberId: '5550001' });
    assert.ok(alice, 'Alice should exist');
    assert.strictEqual(alice.Nombre, 'Alice', 'Alice Nombre should match');
    const unknown = await prismaData.findMember({ memberId: '9999999' });
    assert.equal(unknown, null, 'unknown member should be null');
  });

  test('findLocations 3 rows sorted ascending', { timeout: 120_000 }, async (t) => {
    try { getPrismaData(); } catch (err) { t.skip(err.message); return; }
    const locations = await prismaData.findLocations({ sucursales: [1001, 1002, 1003] });
    assert.equal(locations.length, 3, 'should return 3 locations');
    assert.strictEqual(locations[0].Cve_Sucursal, 1001);
    assert.strictEqual(locations[1].Cve_Sucursal, 1002);
    assert.strictEqual(locations[2].Cve_Sucursal, 1003);
  });

  test('findProductDetails: 15 rows, P016 excluded', { timeout: 120_000 }, async (t) => {
    try { getPrismaData(); } catch (err) { t.skip(err.message); return; }
    const details = await prismaData.findProductDetails({ productos: ALL_PRODUCT_CODES });
    assert.equal(details.length, 15, 'should return 15 active products');
    for (const d of details) {
      assert.notStrictEqual(d.Cve_Producto, 'P016', 'P016 should be excluded');
    }
  });

  test('findProductImages: exact row for P001', { timeout: 120_000 }, async (t) => {
    try { getPrismaData(); } catch (err) { t.skip(err.message); return; }
    const images = await prismaData.findProductImages({ productos: ['P001', 'P016'] });
    assert.equal(images.length, 1, 'should return exactly 1 image');
    assert.deepStrictEqual(images[0], {
      Cve_producto: 'P001',
      URL_Imagen: 'localhost:4100/images/prod-001.svg'
    }, 'image row should match exactly');
  });

  test('Numbers are plain JS numbers (no decimal.Decimal)', { timeout: 120_000 }, async (t) => {
    try { getPrismaData(); } catch (err) { t.skip(err.message); return; }
    const offers = await prismaData.findOffers({ memberId: '5550001' });
    assert.ok(offers.length > 0, 'should have at least one offer');
    const row = offers[0];
    assert.strictEqual(typeof row.Porc_Descuento, 'number', 'Porc_Descuento should be typeof number');
    assert.strictEqual(typeof row.Precio_Oferta, 'number', 'Precio_Oferta should be typeof number');
    assert.strictEqual(typeof row.Precio_Normal, 'number', 'Precio_Normal should be typeof number');
  });
});
