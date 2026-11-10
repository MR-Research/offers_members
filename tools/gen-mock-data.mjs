/**
 * Generator for mock-data/*.json and public/images/prod-00*.svg
 * Runs once to produce the files, then is not required at runtime.
 */

import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// Resolve to the morganite-filigree worktree root (lib/data/ → parent = repo root)
// Use explicit path to avoid worktree context issues with import.meta.url
const EXPLICIT_ROOT = '/workspaces/ofertas_repo-dev-clean/.pendant/worktrees/morganite-filigree';
const MOCK = join(EXPLICIT_ROOT, 'mock-data');
const IMG = join(EXPLICIT_ROOT, 'public', 'images');
mkdirSync(MOCK, { recursive: true });
mkdirSync(IMG, { recursive: true });

// ---- 1. Members (3 rows) ----
const members = [
  { Cve_Compa_ia: 1, Cve_Cliente: 'C0001', NoTarjeta: '5550001', Nombre: 'Alice',  A_Paterno: 'García',  A_Materno: 'López',      Genero: 'F' },
  { Cve_Compa_ia: 1, Cve_Cliente: 'C0002', NoTarjeta: '5550002', Nombre: 'Carlos', A_Paterno: 'Méndez',  A_Materno: 'Hernández', Genero: 'M' },
  { Cve_Compa_ia: 1, Cve_Cliente: 'C0003', NoTarjeta: '5550003', Nombre: 'Marta',  A_Paterno: 'Ruiz',    A_Materno: 'Torres',      Genero: 'F' },
];

// ---- 2. Locations (3 rows) ----
const locations = [
  { Cve_Sucursal: 1001, Descripcion: 'Sucursal Centro' },
  { Cve_Sucursal: 1002, Descripcion: 'Sucursal Norte' },
  { Cve_Sucursal: 1003, Descripcion: 'Sucursal Sur' },
];

// ---- 3. Products (16 rows) ----
const products = [
  { Cve_Producto: 'P001', Descripcion: 'Bebida Cola 355 ml',   Contenido_Pieza: '355 ml',  status: 'AC' },
  { Cve_Producto: 'P002', Descripcion: 'Bebida Cola 1 L',      Contenido_Pieza: '1 L',     status: 'AC' },
  { Cve_Producto: 'P003', Descripcion: 'Jugo de Naranja 1 L',  Contenido_Pieza: '1 L',     status: 'AC' },
  { Cve_Producto: 'P004', Descripcion: 'Agua Mineral 1.5 L',   Contenido_Pieza: '1.5 L',   status: 'AC' },
  { Cve_Producto: 'P005', Descripcion: 'Galleta Salada 200 g', Contenido_Pieza: '200 g',   status: 'AC' },
  { Cve_Producto: 'P006', Descripcion: 'Cereal de Maíz 400 g', Contenido_Pieza: '400 g',   status: 'AC' },
  { Cve_Producto: 'P007', Descripcion: 'Café Soluble 95 g',    Contenido_Pieza: '95 g',    status: 'AC' },
  { Cve_Producto: 'P008', Descripcion: 'Leche Entera 1 L',     Contenido_Pieza: '1 L',     status: 'AC' },
  { Cve_Producto: 'P009', Descripcion: 'Queso Manchego 250 g', Contenido_Pieza: '250 g',   status: 'AC' },
  { Cve_Producto: 'P010', Descripcion: 'Jamón Cocido 200 g',   Contenido_Pieza: '200 g',   status: 'AC' },
  { Cve_Producto: 'P011', Descripcion: 'Pasta Espagueti 500 g',Contenido_Pieza: '500 g',   status: 'AC' },
  { Cve_Producto: 'P012', Descripcion: 'Arroz 1 kg',           Contenido_Pieza: '1 kg',    status: 'AC' },
  { Cve_Producto: 'P013', Descripcion: 'Aceite de Oliva 750 ml',Contenido_Pieza: '750 ml',  status: 'AC' },
  { Cve_Producto: 'P014', Descripcion: 'Atún en Lata 120 g',   Contenido_Pieza: '120 g',   status: 'AC' },
  { Cve_Producto: 'P015', Descripcion: 'Salsa de Tomate 500 ml',Contenido_Pieza: '500 ml',  status: 'AC' },
  { Cve_Producto: 'P016', Descripcion: 'Producto Descontinuado',Contenido_Pieza: '100 g',  status: 'IN' },
];

products.forEach(p => {
  p.Cve_Presentacion = 'U1';
  p.Cantidad_Piezas = 1;
  p.Factor_Conversion = 1;
});

// ---- 4. Images (15 rows, only active products P001–P015) ----
const images = products
  .filter(p => p.status === 'AC')
  .map(p => ({
    Cve_producto: p.Cve_Producto,
    Descripcion: p.Descripcion,
    URL_Imagen: `localhost:4100/images/${p.Cve_Producto.toLowerCase().replace('p', 'prod-')}.svg`,
    status: 'AC',
  }));

// ---- 5. Offers (39 rows) ----
// Precio_Normal per product
const precioNormalMap = {
  P001: 12.50, P002: 18.00, P003: 22.75, P004: 15.00, P005: 24.90,
  P006: 38.50, P007: 45.20, P008: 21.00, P009: 52.35, P010: 48.75,
  P011: 19.90, P012: 34.00, P013: 89.90, P014: 27.60, P015: 16.80,
};

// Porc_Descuento cycles by product index (1-based within active set)
const porcs = [10, 15, 20, 25, 30, 10, 15, 20, 25, 30, 10, 15, 20, 25, 30];

// Member store distribution:
// Alice (5550001): Store 1001: P001..P010, Store 1002: P002,P004,P006,P008,P010,P012,P014, Store 1003: P003,P005,P007,P009,P011,P013
// Carlos (5550002): Store 1001: P001..P012
// Marta (5550003): Store 1002: P003,P005,P007,P011

const memberDistrib = [
  {
    member: { NoTarjeta: '5550001' },
    stores: [
      { Cve_Sucursal: 1001, products: ['P001','P002','P003','P004','P005','P006','P007','P008','P009','P010'] },
      { Cve_Sucursal: 1002, products: ['P002','P004','P006','P008','P010','P012','P014'] },
      { Cve_Sucursal: 1003, products: ['P003','P005','P007','P009','P011','P013'] },
    ],
  },
  {
    member: { NoTarjeta: '5550002' },
    stores: [
      { Cve_Sucursal: 1001, products: ['P001','P002','P003','P004','P005','P006','P007','P008','P009','P010','P011','P012'] },
    ],
  },
  {
    member: { NoTarjeta: '5550003' },
    stores: [
      { Cve_Sucursal: 1002, products: ['P003','P005','P007','P011'] },
    ],
  },
];

const offers = [];
memberDistrib.forEach(md => {
  md.stores.forEach(store => {
    store.products.forEach(cveProducto => {
      const porc = porcs[parseInt(cveProducto.replace('P', '')) - 1];
      const precioNormal = precioNormalMap[cveProducto];
      const precioOferta = Math.round(precioNormal * (1 - porc / 100) * 100) / 100;
      offers.push({
        Cve_Compa_ia: 1,
        Cve_Sucursal: store.Cve_Sucursal,
        Cve_Producto: cveProducto,
        Cve_Presentacion: 'U1',
        NoTarjeta: md.member.NoTarjeta,
        Porc_Descuento: porc,
        Precio_Oferta: precioOferta,
        Precio_Normal: precioNormal,
      });
    });
  });
});

// Sort offers: by member NoTarjeta, then store, then product (explicit comparisons)
offers.sort((a, b) => {
  if (a.NoTarjeta < b.NoTarjeta) return -1;
  if (a.NoTarjeta > b.NoTarjeta) return 1;
  if (a.Cve_Sucursal < b.Cve_Sucursal) return -1;
  if (a.Cve_Sucursal > b.Cve_Sucursal) return 1;
  if (a.Cve_Producto < b.Cve_Producto) return -1;
  if (a.Cve_Producto > b.Cve_Producto) return 1;
  return 0;
});

// ---- Write JSON files ----
function writeJson(name, data) {
  const dest = join(MOCK, name);
  writeFileSync(dest, JSON.stringify(data, null, 2) + '\n');
  console.log(`  ✓ ${name}  (${data.length} rows)`);
}

console.log('Generating mock-data/*.json …');
writeJson('members.json', members);
writeJson('locations.json', locations);
writeJson('products.json', products);
writeJson('images.json', images);
writeJson('offers.json', offers);

// ---- 6. Generate SVG placeholder images (15 files) ----
const productLabels = {
  P001: 'Cola 355 ml', P002: 'Cola 1 L', P003: 'Jugo Naranja 1 L',
  P004: 'Agua Mineral 1.5 L', P005: 'Galleta Salada 200 g',
  P006: 'Cereal Maíz 400 g', P007: 'Café Soluble 95 g',
  P008: 'Leche Entera 1 L', P009: 'Queso Manchego 250 g',
  P010: 'Jamón Cocido 200 g', P011: 'Pasta Espagueti 500 g',
  P012: 'Arroz 1 kg', P013: 'Aceite de Oliva 750 ml',
  P014: 'Atún en Lata 120 g', P015: 'Salsa de Tomate 500 ml',
};

const bgColors = [
  '#ef4444','#f97316','#f59e0b','#eab308','#84cc16',
  '#22c55e','#14b8a6','#06b6d4','#3b82f6','#6366f1',
  '#8b5cf6','#a855f7','#d946ef','#ec4899','#f43f5e',
];

console.log('Generating public/images/prod-00*.svg …');
for (let i = 1; i <= 15; i++) {
  const code = `P${String(i).padStart(2, '0')}`;
  const label = productLabels[code] || '';
  const color = bgColors[i - 1];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
  <rect width="300" height="300" rx="16" fill="${color}"/>
  <text x="150" y="140" font-family="sans-serif" font-size="44" font-weight="bold" fill="#ffffff" text-anchor="middle">${code}</text>
  <text x="150" y="190" font-family="sans-serif" font-size="22" fill="#e0e7ff" text-anchor="middle">${label}</text>
</svg>`;
  writeFileSync(join(IMG, `prod-${String(i).padStart(3, '0')}.svg`), svg);
  console.log(`  ✓ prod-${String(i).padStart(3, '0')}.svg`);
}

console.log('Done.');
