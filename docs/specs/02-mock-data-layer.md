# Spec 02 — Mock data layer (JSON) + member mock data

Authoritative contract for sub-agent **SA-2**. File ownership: you may ONLY create/modify:
- `mock-data/members.json`, `mock-data/locations.json`, `mock-data/products.json`,
  `mock-data/images.json`, `mock-data/offers.json`
- `public/images/prod-001.svg` … `public/images/prod-015.svg`
- `lib/data/mockData.js`
- optionally `tools/gen-mock-data.mjs` (a generator script that produced the JSON files)

Do NOT touch `schema.prisma`, `prisma/`, `package.json`, `server.js`, `tests/`,
`playwright.config.*`, or any other file. Do NOT run `npm install`. Do NOT run git commands.

## 1. The dataset (deterministic — exactly these rows)

All rows use plain JSON (numbers are JSON numbers, strings are JSON strings).
The company is always `Cve_Compa_ia: 1`. The dev server port for product images is `4100`.

### `mock-data/members.json` — array of 3 (mock data for member IDs)

```json
[
  { "Cve_Compa_ia": 1, "Cve_Cliente": "C0001", "NoTarjeta": "5550001", "Nombre": "Alice",  "A_Paterno": "García",  "A_Materno": "López",      "Genero": "F" },
  { "Cve_Compa_ia": 1, "Cve_Cliente": "C0002", "NoTarjeta": "5550002", "Nombre": "Carlos", "A_Paterno": "Méndez",  "A_Materno": "Hernández", "Genero": "M" },
  { "Cve_Compa_ia": 1, "Cve_Cliente": "C0003", "NoTarjeta": "5550003", "Nombre": "Marta",  "A_Paterno": "Ruiz",    "A_Materno": "Torres",      "Genero": "F" }
]
```

### `mock-data/locations.json` — array of 3

```json
[
  { "Cve_Sucursal": 1001, "Descripcion": "Sucursal Centro" },
  { "Cve_Sucursal": 1002, "Descripcion": "Sucursal Norte" },
  { "Cve_Sucursal": 1003, "Descripcion": "Sucursal Sur" }
]
```

### `mock-data/products.json` — array of 16 (one row per product; all presentation `U1`)

Rows (in this order): P001–P015 with `status: "AC"`, then P016 with `status: "IN"`.
Common fields: `"Cve_Presentacion": "U1"`, `"Cantidad_Piezas": 1`, `"Factor_Conversion": 1`.

| Cve_Producto | Descripcion                | Contenido_Pieza | status |
|--------------|----------------------------|-----------------|--------|
| P001 | Bebida Cola 355 ml    | 355 ml  | AC |
| P002 | Bebida Cola 1 L       | 1 L     | AC |
| P003 | Jugo de Naranja 1 L   | 1 L     | AC |
| P004 | Agua Mineral 1.5 L    | 1.5 L   | AC |
| P005 | Galleta Salada 200 g  | 200 g   | AC |
| P006 | Cereal de Maíz 400 g  | 400 g   | AC |
| P007 | Café Soluble 95 g     | 95 g    | AC |
| P008 | Leche Entera 1 L      | 1 L     | AC |
| P009 | Queso Manchego 250 g  | 250 g   | AC |
| P010 | Jamón Cocido 200 g    | 200 g   | AC |
| P011 | Pasta Espagueti 500 g | 500 g   | AC |
| P012 | Arroz 1 kg            | 1 kg    | AC |
| P013 | Aceite de Oliva 750 ml| 750 ml  | AC |
| P014 | Atún en Lata 120 g    | 120 g   | AC |
| P015 | Salsa de Tomate 500 ml| 500 ml  | AC |
| P016 | Producto Descontinuado| 100 g   | IN |

### `mock-data/images.json` — array of 15 (one per ACTIVE product P001–P015; none for P016)

Each row: `{ "Cve_producto": "P0XX", "Descripcion": <same Descripcion as the product>, "URL_Imagen": "localhost:4100/images/prod-0XX.svg", "status": "AC" }`
where `0XX` is the product number zero-padded to 3 digits (e.g. `P001` → `prod-001`).

### `mock-data/offers.json` — array of 39

Each row: `{ "Cve_Compa_ia": 1, "Cve_Sucursal": <store>, "Cve_Producto": "P0XX", "Cve_Presentacion": "U1", "NoTarjeta": "<card>", "Porc_Descuento": <pct>, "Precio_Oferta": <computed>, "Precio_Normal": <price> }`

Precio_Normal per product (fixed):

| Product | P001 | P002 | P003 | P004 | P005 | P006 | P007 | P008 | P009 | P010 | P011 | P012 | P013 | P014 | P015 |
|---------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|------|
| Price   | 12.50| 18.00| 22.75| 15.00| 24.90| 38.50| 45.20| 21.00| 52.35| 48.75| 19.90| 34.00| 89.90| 27.60| 16.80 |

Porc_Descuento per product cycles by product index: P001→10, P002→15, P003→20, P004→25, P005→30,
P006→10, P007→15, P008→20, P009→25, P010→30, P011→10, P012→15, P013→20, P014→25, P015→30.

`Precio_Oferta = Math.round(Precio_Normal * (1 - Porc_Descuento/100) * 100) / 100`.

Expected spot-check values: P001→11.25, P002→15.30, P003→18.20, P004→11.25, P005→17.43,
P006→34.65, P007→38.42, P008→16.80, P009→39.26, P010→34.13, P011→17.91, P012→28.90,
P013→71.92, P014→20.70, P015→11.76.

Offer distribution:

| NoTarjeta | Member | Store 1001 (Centro) | Store 1002 (Norte) | Store 1003 (Sur) | Total |
|-----------|--------|---------------------|--------------------|-----------------|-------|
| 5550001   | Alice  | P001…P010 (10)      | P002,P004,P006,P008,P010,P012,P014 (7) | P003,P005,P007,P009,P011,P013 (6) | 23 |
| 5550002   | Carlos | P001…P012 (12)      | —                  | —               | 12 |
| 5550003   | Marta  | —                   | P003,P005,P007,P011 (4) | —              | 4  |

Total = 39 rows. Row order in the file: by member (5550001, 5550002, 5550003), then by store,
then by Cve_Producto ascending.

### `public/images/prod-001.svg` … `prod-015.svg`

15 simple placeholder SVGs (300×300): a rounded rectangle with a distinct background color per
product (pick 15 colors), the product code (e.g. `P001`) centered in a large font, and the short
product label (e.g. `Cola 355 ml`) below it. Example shape:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
  <rect width="300" height="300" rx="16" fill="#4f46e5"/>
  <text x="150" y="140" font-family="sans-serif" font-size="44" font-weight="bold" fill="#ffffff" text-anchor="middle">P001</text>
  <text x="150" y="190" font-family="sans-serif" font-size="22" fill="#e0e7ff" text-anchor="middle">Cola 355 ml</text>
</svg>
```

## 2. `lib/data/mockData.js` — the mock data layer module (ESM)

Pure Node (only `node:fs`, `node:path` — no dependency on `@prisma/client` or any other package).
Loads the five JSON files once (module-level cache) and exposes this exact async API. Both the
SQLite/Prisma backend (Spec 03) and the server use the same signatures, so keep them identical:

```js
// Resolve mock-data/ relative to this file (lib/data/ → repo root → mock-data/)
// import.meta.url based; do NOT depend on process.cwd().

export async function findOffers({ memberId, sucursales })  // → OfferRow[]
export async function findMember({ memberId })             // → MemberRow | null
export async function findLocations({ sucursales })        // → LocationRow[]
export async function findProductDetails({ productos })    // → ProductDetailRow[]
export async function findProductImages({ productos })     // → ProductImageRow[]
```

Semantics:
- `findOffers({ memberId, sucursales })`: rows from `offers.json` with `NoTarjeta === memberId`;
  if `sucursales` (array) is provided, keep only rows whose `Cve_Sucursal` is in it.
- `findMember({ memberId })`: first row of `members.json` with `NoTarjeta === memberId`, or `null`.
- `findLocations({ sucursales })`: rows of `locations.json` whose `Cve_Sucursal` is in `sucursales`.
- `findProductDetails({ productos })`: rows of `products.json` with `status === 'AC'` AND
  `Cve_Producto` in `productos`. (Inactive products like P016 must never be returned.)
- `findProductImages({ productos })`: rows of `images.json` whose `Cve_producto` is in `productos`,
  mapped to exactly `{ Cve_producto, URL_Imagen }`.
- Deterministic ordering: return arrays sorted by
  `(Cve_Sucursal asc, Cve_Producto asc, Cve_Presentacion asc)` for offers, `Cve_Sucursal asc` for
  locations, `(Cve_Producto asc, Cve_Presentacion asc)` for product details, `Cve_producto asc`
  for images. Sorting must be applied even though the files are already in this order.
- Return plain objects (deep-copy the cached rows, e.g. `JSON.parse(JSON.stringify(row))` or
  structured clone) so callers can never mutate the cache. All numbers must be plain JS numbers.

## 3. Verification you MUST perform (and report output)

1. `node --check lib/data/mockData.js` (syntax).
2. A throwaway script (do NOT commit it, or put it under /tmp) that imports `lib/data/mockData.js`
   and asserts:
   - file counts: members 3, locations 3, products 16, images 15, offers 39
   - `findOffers({memberId:'5550001'})` → 23 rows; with `sucursales:[1001]` → 10
   - `findOffers({memberId:'5550002'})` → 12; `findOffers({memberId:'5550003'})` → 4
   - `findOffers({memberId:'9999999'})` → `[]`
   - `findMember({memberId:'5550001'})` → `Nombre === 'Alice'`; unknown → `null`
   - `findLocations({sucursales:[1001,1002,1003]})` → 3 rows in order 1001,1002,1003
   - `findProductDetails({productos:[…all 16 codes…]})` → 15 rows (P016 excluded)
   - `findProductImages({productos:['P001','P016']})` → 1 row `{Cve_producto:'P001', URL_Imagen:'localhost:4100/images/prod-001.svg'}`
   - every offer row satisfies `Precio_Oferta < Precio_Normal` and equals
     `Math.round(Precio_Normal * (1 - Porc_Descuento/100) * 100) / 100`
   - `fs.existsSync('public/images/prod-001.svg')` … `prod-015.svg` all true
3. Report: files created, assertion results.
