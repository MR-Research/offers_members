/**
 * Mock data layer — pure Node, no npm dependencies.
 * Loads the five JSON files once (module-level cache) and exposes an async API.
 */

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolve the repo root from this file's location (lib/data/ → parent = repo root)
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..', '..');
const MOCK = join(ROOT, 'mock-data');

// Load and parse all five JSON files once
const rawMembers = JSON.parse(readFileSync(join(MOCK, 'members.json'), 'utf8'));
const rawLocations = JSON.parse(readFileSync(join(MOCK, 'locations.json'), 'utf8'));
const rawProducts = JSON.parse(readFileSync(join(MOCK, 'products.json'), 'utf8'));
const rawImages = JSON.parse(readFileSync(join(MOCK, 'images.json'), 'utf8'));
const rawOffers = JSON.parse(readFileSync(join(MOCK, 'offers.json'), 'utf8'));

/** Deep-copy helper */
function clone(rows) {
  return rows.map(r => JSON.parse(JSON.stringify(r)));
}

/**
 * findOffers({ memberId, sucursales }) → OfferRow[]
 *   Rows from offers.json with NoTarjeta === memberId;
 *   if memberId is omitted (null/undefined/'') no member filter is applied (all rows);
 *   if sucursales (array) is provided, filter to Cve_Sucursal ∈ sucursales.
 *   Sorted by (Cve_Sucursal asc, Cve_Producto asc, Cve_Presentacion asc).
 */
export async function findOffers({ memberId, sucursales } = {}) {
  let rows = clone(rawOffers);
  if (memberId !== undefined && memberId !== null && memberId !== '') {
    rows = rows.filter(r => r.NoTarjeta === memberId);
  }
  if (sucursales && sucursales.length > 0) {
    const sSet = new Set(sucursales);
    rows = rows.filter(r => sSet.has(r.Cve_Sucursal));
  }
  rows.sort((a, b) => {
    if (a.Cve_Sucursal !== b.Cve_Sucursal) return a.Cve_Sucursal - b.Cve_Sucursal;
    if (a.Cve_Producto !== b.Cve_Producto) return a.Cve_Producto < b.Cve_Producto ? -1 : 1;
    return (a.Cve_Presentacion || '').localeCompare(b.Cve_Presentacion || '');
  });
  return rows;
}

/**
 * findMember({ memberId }) → MemberRow | null
 *   First row of members.json with NoTarjeta === memberId, or null.
 */
export async function findMember({ memberId }) {
  const row = rawMembers.find(r => r.NoTarjeta === memberId);
  return row ? JSON.parse(JSON.stringify(row)) : null;
}

/**
 * findLocations({ sucursales }) → LocationRow[]
 *   Rows of locations.json whose Cve_Sucursal is in sucursales.
 *   Sorted by Cve_Sucursal asc.
 */
export async function findLocations({ sucursales }) {
  const sSet = new Set(sucursales);
  const rows = clone(rawLocations).filter(r => sSet.has(r.Cve_Sucursal));
  rows.sort((a, b) => a.Cve_Sucursal - b.Cve_Sucursal);
  return rows;
}

/**
 * findProductDetails({ productos }) → ProductDetailRow[]
 *   Rows of products.json with status === 'AC' AND Cve_Producto in productos.
 *   Sorted by (Cve_Producto asc, Cve_Presentacion asc).
 */
export async function findProductDetails({ productos }) {
  const pSet = new Set(productos);
  const rows = clone(rawProducts).filter(r => r.status === 'AC' && pSet.has(r.Cve_Producto));
  rows.sort((a, b) => {
    if (a.Cve_Producto !== b.Cve_Producto) return a.Cve_Producto < b.Cve_Producto ? -1 : 1;
    return (a.Cve_Presentacion || '').localeCompare(b.Cve_Presentacion || '');
  });
  return rows;
}

/**
 * findProductImages({ productos }) → ProductImageRow[]
 *   Rows of images.json whose Cve_producto is in productos, mapped to
 *   exactly { Cve_producto, URL_Imagen }.
 *   Sorted by Cve_producto asc.
 */
export async function findProductImages({ productos }) {
  const pSet = new Set(productos);
  const rows = clone(rawImages)
    .filter(r => pSet.has(r.Cve_producto))
    .map(r => ({ Cve_producto: r.Cve_producto, URL_Imagen: r.URL_Imagen }));
  rows.sort((a, b) => a.Cve_producto < b.Cve_producto ? -1 : 1);
  return rows;
}

export default { findOffers, findMember, findLocations, findProductDetails, findProductImages };
