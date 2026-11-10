import test from 'node:test';
import assert from 'node:assert/strict';
import mockData from '../../lib/data/mockData.js';

// Contract: lib/data/mockData.js — five async functions
const { findOffers, findMember, findLocations, findProductDetails, findProductImages } = mockData;

// Expected row counts from the mock dataset (Spec 02 §1)
const EXPECTED_COUNTS = { members: 3, locations: 3, products: 16, images: 15, offers: 39 };

// Product codes P001…P016 (3-digit zero-padded)
const ALL_PRODUCT_CODES = Array.from({ length: 16 }, (_, i) => `P${String(i + 1).padStart(3, '0')}`);

// Prices and discounts from Spec 02 §1
const PRICES = {
  P001: 12.50, P002: 18.00, P003: 22.75, P004: 15.00, P005: 24.90,
  P006: 38.50, P007: 45.20, P008: 21.00, P009: 52.35, P010: 48.75,
  P011: 19.90, P012: 34.00, P013: 89.90, P014: 27.60, P015: 16.80
};
const DISCOUNTS = {
  P001: 10, P002: 15, P003: 20, P004: 25, P005: 30,
  P006: 10, P007: 15, P008: 20, P009: 25, P010: 30,
  P011: 10, P012: 15, P013: 20, P014: 25, P015: 30
};

// ─── Subtest 1: Raw JSON files load and contain the contract row counts ───

test('raw JSON files load and contain expected row counts', async () => {
  // We verify row counts by inspecting the data returned from each function.
  // The module caches the parsed JSON on first import; calling any function
  // causes the files to be loaded.  We check counts via findMember (members),
  // findLocations (locations), findProductDetails (active products),
  // findProductImages (images), and findOffers (offers).

  const members = [];
  // findMember only returns one row; reconstruct total members from known IDs.
  // Instead, we rely on the fact that mockData loads ALL files at module scope.
  // The most direct check: load each JSON file path from the module's internals
  // if exposed, or verify via known lookups.  Since the spec says "row counts 3/3/16/15/39"
  // we verify by asserting the dataset dimensions indirectly:
  // - findMember with all 3 known IDs → 3 distinct results
  // - findLocations with all 3 sucursales → 3 rows
  // - findProductDetails with all 16 codes → 15 (P016 excluded)
  // - findProductImages with all 15 active codes → 15 rows
  // - findOffers with no filter → 39 rows

  // Members: we can't enumerate all members from the API directly, but we know
  // there are 3 known card IDs.  Count offers to infer the data loaded.
  // A better approach: verify counts through the functions that return arrays.

  const locations = await findLocations({ sucursales: [1001, 1002, 1003] });
  assert.equal(locations.length, EXPECTED_COUNTS.locations, 'locations count should be 3');

  const products = await findProductDetails({ productos: ALL_PRODUCT_CODES });
  assert.equal(products.length, 15, 'active products count should be 15 (P016 excluded)');

  // For images: we need to pass the active product codes.  We'll use the
  // product codes we know from products: ALL except P016.
  const activeCodes = products.map(p => p.Cve_Producto);
  // Also include P016 to verify it has no image (P016 is not in images.json)
  const imageCodes = [...ALL_PRODUCT_CODES];
  const images = await findProductImages({ productos: imageCodes });
  assert.equal(images.length, EXPECTED_COUNTS.images, 'images count should be 15');

  // Offers: unfiltered should return all 39
  const allOffers = await findOffers({});
  assert.equal(allOffers.length, EXPECTED_COUNTS.offers, 'offers count should be 39');

  // Members: 3 known card IDs
  for (const id of ['5550001', '5550002', '5550003']) {
    const m = await findMember({ memberId: id });
    assert.ok(m, `member ${id} should exist`);
  }
  // Unknown member
  const unknown = await findMember({ memberId: '9999999' });
  assert.equal(unknown, null, 'unknown member should be null');
});

// ─── Subtest 2: Every offer row has ONLY the expected keys + Precio_Oferta < Precio_Normal ───

test('offer rows have correct keys and Precio_Oferta < Precio_Normal', async () => {
  const expectedKeys = new Set([
    'Cve_Compa_ia', 'Cve_Sucursal', 'Cve_Producto', 'Cve_Presentacion',
    'NoTarjeta', 'Porc_Descuento', 'Precio_Oferta', 'Precio_Normal'
  ]);

  const allOffers = await findOffers({});
  assert.ok(allOffers.length > 0, 'should have offers');

  for (const row of allOffers) {
    // Check keys
    const rowKeys = new Set(Object.keys(row));
    assert.strictEqual(rowKeys.size, expectedKeys.size,
      `row should have exactly ${expectedKeys.size} keys`);
    for (const k of rowKeys) {
      assert.ok(expectedKeys.has(k), `unexpected key: ${k}`);
    }
    for (const k of expectedKeys) {
      assert.ok(rowKeys.has(k), `missing key: ${k}`);
    }

    // Check Precio_Oferta < Precio_Normal
    assert.ok(
      row.Precio_Oferta < row.Precio_Normal,
      `Precio_Oferta (${row.Precio_Oferta}) must be < Precio_Normal (${row.Precio_Normal}) for product ${row.Cve_Producto} at sucursal ${row.Cve_Sucursal}`
    );

    // Verify computed Precio_Oferta matches spec formula
    const price = PRICES[row.Cve_Producto];
    const discount = DISCOUNTS[row.Cve_Producto];
    if (price !== undefined && discount !== undefined) {
      const expectedPrice = Math.round(price * (1 - discount / 100) * 100) / 100;
      assert.strictEqual(row.Precio_Oferta, expectedPrice,
        `Precio_Oferta for ${row.Cve_Producto} should be ${expectedPrice}`);
    }
  }
});

// ─── Subtest 3: findOffers per member with store filter (Alice) ───

test('findOffers Alice (5550001): 23 total, 10 @1001, 7 @1002, 6 @1003', async () => {
  const all = await findOffers({ memberId: '5550001' });
  assert.equal(all.length, 23, 'Alice should have 23 offers');

  const at1001 = await findOffers({ memberId: '5550001', sucursales: [1001] });
  assert.equal(at1001.length, 10, 'Alice @ 1001 should have 10 offers');

  const at1002 = await findOffers({ memberId: '5550001', sucursales: [1002] });
  assert.equal(at1002.length, 7, 'Alice @ 1002 should have 7 offers');

  const at1003 = await findOffers({ memberId: '5550001', sucursales: [1003] });
  assert.equal(at1003.length, 6, 'Alice @ 1003 should have 6 offers');
});

// ─── Subtest 4: findOffers for Carlos (12 @1001), Marta (4 @1002), unknown ([]) ───

test('findOffers Carlos (5550002): 12 all @1001; Marta (5550003): 4 all @1002; unknown: []', async () => {
  // Carlos
  const carlos = await findOffers({ memberId: '5550002' });
  assert.equal(carlos.length, 12, 'Carlos should have 12 offers');
  for (const row of carlos) {
    assert.strictEqual(row.Cve_Sucursal, 1001, 'Carlos offers should all be at store 1001');
  }

  // Marta
  const marta = await findOffers({ memberId: '5550003' });
  assert.equal(marta.length, 4, 'Marta should have 4 offers');
  for (const row of marta) {
    assert.strictEqual(row.Cve_Sucursal, 1002, 'Marta offers should all be at store 1002');
  }

  // Unknown card
  const unknown = await findOffers({ memberId: '9999999' });
  assert.ok(Array.isArray(unknown), 'unknown card should return an array');
  assert.equal(unknown.length, 0, 'unknown card should return []');
});

// ─── Subtest 5: findMember Alice (5550001) / null (unknown) ───

test('findMember Alice and unknown card', async () => {
  const alice = await findMember({ memberId: '5550001' });
  assert.ok(alice, 'Alice should exist');
  assert.strictEqual(alice.Nombre, 'Alice', 'Alice Nombre should match');
  assert.strictEqual(alice.Cve_Cliente, 'C0001', 'Alice Cve_Cliente should be C0001');

  const unknown = await findMember({ memberId: '9999999' });
  assert.equal(unknown, null, 'unknown member should be null');
});

// ─── Subtest 6: findLocations sorted regardless of input order ───

test('findLocations sorted ascending regardless of input order', async () => {
  const result = await findLocations({ sucursales: [1003, 1001, 1002] });
  assert.equal(result.length, 3, 'should return 3 locations');

  // Check ascending order
  assert.strictEqual(result[0].Cve_Sucursal, 1001);
  assert.strictEqual(result[1].Cve_Sucursal, 1002);
  assert.strictEqual(result[2].Cve_Sucursal, 1003);
});

// ─── Subtest 7: findProductDetails excludes P016 → 15 rows ───

test('findProductDetails with all 16 products returns 15 (P016 excluded)', async () => {
  const details = await findProductDetails({ productos: ALL_PRODUCT_CODES });
  assert.equal(details.length, 15, 'should return 15 active products');

  for (const d of details) {
    assert.notStrictEqual(d.Cve_Producto, 'P016', 'P016 should be excluded');
    assert.strictEqual(d.status, 'AC', 'all returned products should have status AC');
  }
});

// ─── Subtest 8: findProductImages exact row ───

test('findProductImages returns exact row for P001', async () => {
  const images = await findProductImages({ productos: ['P001', 'P016'] });
  assert.equal(images.length, 1, 'should return exactly 1 image');

  const expected = {
    Cve_producto: 'P001',
    URL_Imagen: 'localhost:4100/images/prod-001.svg'
  };
  assert.deepStrictEqual(images[0], expected, 'image row should match exactly');
});

// ─── Subtest 9: Determinism — double-call deep-equal, first row has Cve_Sucursal 1001 ───

test('determinism: two calls return deep-equal arrays; first row Cve_Sucursal is 1001', async () => {
  const first = await findOffers({ memberId: '5550001' });
  const second = await findOffers({ memberId: '5550001' });
  assert.deepStrictEqual(first, second, 'two calls should return deep-equal results');

  assert.strictEqual(first.length, second.length, 'lengths should match');

  // First returned row should have Cve_Sucursal === 1001 (sorted by sucursal asc)
  assert.strictEqual(first[0].Cve_Sucursal, 1001, 'first row Cve_Sucursal should be 1001');
});
