// Prisma (SQLite) data backend.
//
// Same API contract as lib/data/mockData.js (docs/specs/02-mock-data-layer.md §2),
// backed by the Prisma ORM with a SQLite datasource (see schema.prisma).
// The PrismaClient is constructed lazily at module load: the constructor does not open a
// database connection, so importing this module is always safe. Queries connect via the
// DATABASE_URL environment variable.
//
// The simplified schema only uses SQLite-compatible column types (Int/Float/String/DateTime),
// so Prisma returns plain JS numbers — no Decimal `.toNumber()` conversion is needed.

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Offers assigned to a member card (IA_ofertas_clusters).
 * @param {{ memberId: string, sucursales?: number[] }} params
 *   memberId  → NoTarjeta
 *   sucursales → optional list of Cve_Sucursal to restrict the result
 */
export async function findOffers({ memberId, sucursales }) {
  return prisma.iA_ofertas_clusters.findMany({
    where: {
      NoTarjeta: memberId,
      ...(sucursales ? { Cve_Sucursal: { in: sucursales } } : {}),
    },
    orderBy: [{ Cve_Sucursal: 'asc' }, { Cve_Producto: 'asc' }, { Cve_Presentacion: 'asc' }],
  });
}

/** Member (club card holder) minimal info — GR_ClubPrecios. Returns null when not found. */
export async function findMember({ memberId }) {
  return prisma.gR_ClubPrecios.findFirst({
    where: { NoTarjeta: memberId },
  });
}

/** Stores (GC_Almacenes) whose Cve_Sucursal is in the given list. */
export async function findLocations({ sucursales }) {
  return prisma.gC_Almacenes.findMany({
    where: { Cve_Sucursal: { in: sucursales } },
    orderBy: { Cve_Sucursal: 'asc' },
  });
}

/** Active product presentations (IM_Productos_Presentacion, status 'AC') for the given products. */
export async function findProductDetails({ productos }) {
  return prisma.iM_Productos_Presentacion.findMany({
    where: { status: 'AC', Cve_Producto: { in: productos } },
    orderBy: [{ Cve_Producto: 'asc' }, { Cve_Presentacion: 'asc' }],
  });
}

/** Product images (IM_Imagenes_Productos) for the given products. */
export async function findProductImages({ productos }) {
  return prisma.iM_Imagenes_Productos.findMany({
    select: { Cve_producto: true, URL_Imagen: true },
    where: { Cve_producto: { in: productos } },
    orderBy: { Cve_producto: 'asc' },
  });
}

/** Release the underlying database connection (used by tests/servers on shutdown). */
export async function close() {
  await prisma.$disconnect();
}
