# Spec 01 — Simplified Prisma schema (SQLite) + seed script

Authoritative contract for sub-agent **SA-1**. File ownership: you may ONLY create/modify
`schema.prisma` and files under `prisma/`. Do NOT touch `package.json`, `server.js`,
`mock-data/`, `lib/`, `tests/`, or any other file. Do NOT run `npm install`. Do NOT run git commands.

## 1. Target content of `schema.prisma`

Replace the entire current `schema.prisma` (which models a huge SQL Server schema) with EXACTLY
the content below. Rationale: only the models/fields needed to render the product catalog
(see `server.js` → `getData`), and the datasource is switched from `sqlserver` to `sqlite`
(SQLite does not support `@db.SmallInt` / `@db.VarChar` / `@db.Decimal` / `@db.Money` / `@db.TinyInt`,
so all numeric fields are `Int`/`Float`).

```prisma
// Simplified Prisma schema for the Ofertas catalog.
//
// Only the models and fields required to render products in the catalog are kept:
//   - IA_ofertas_clusters:      offers assigned to a member card, per store
//   - GR_ClubPrecios:           member (club card holder) minimal info
//   - GC_Almacenes:             stores (branches)
//   - IM_Productos_Presentacion: product presentation minimal info
//   - IM_Imagenes_Productos:    product image URL
//
// The datasource targets SQLite, so SQL-Server-specific column types
// (@db.SmallInt, @db.VarChar, @db.Decimal, @db.Money, @db.TinyInt, @db.Char, @db.DateTime)
// are removed and numeric columns use Int / Float.

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

/// Oferta (deal) assigned to a member card at a store.
model IA_ofertas_clusters {
  Cve_Compa_ia     Int
  Cve_Sucursal     Int
  Cve_Producto     String
  Cve_Presentacion String
  NoTarjeta        String
  Porc_Descuento   Float
  Precio_Oferta    Float  @default(0)
  Precio_Normal    Float  @default(0)

  @@id([Cve_Compa_ia, Cve_Sucursal, Cve_Producto, Cve_Presentacion, NoTarjeta])
}

/// Member (club card holder) — minimal data for the memberID page.
model GR_ClubPrecios {
  Cve_Compa_ia Int
  Cve_Cliente  String
  NoTarjeta    String
  Nombre       String?
  A_Paterno    String?
  A_Materno    String?
  Genero       String?

  @@id([Cve_Compa_ia, Cve_Cliente])
}

/// Store (branch) — minimal data for the location selector.
model GC_Almacenes {
  Cve_Sucursal Int
  Descripcion  String?

  @@id([Cve_Sucursal])
}

/// Product presentation — minimal data for the product card.
model IM_Productos_Presentacion {
  Cve_Producto      String
  Cve_Presentacion String
  Descripcion       String?
  Cantidad_Piezas   Float?
  Contenido_Pieza   String?
  Factor_Conversion Float?
  status            String?

  @@id([Cve_Producto, Cve_Presentacion])
}

/// Product image.
model IM_Imagenes_Productos {
  Cve_producto String  @id
  Descripcion  String
  URL_Imagen   String
  status       String?
}
```

Keep the model names EXACTLY as above: the generated Prisma client exposes
`iA_ofertas_clusters`, `gR_ClubPrecios`, `gC_Almacenes`, `iM_Productos_Presentacion`,
`iM_Imagenes_Productos`, which is what the application code references.

`package.json` already contains `"prisma": { "seed": "node prisma/seed.js" }` — do not change it.

## 2. `prisma/seed.js` (ESM, the repo has `"type": "module"`)

Creates the SQLite database content from the JSON mock data files.

Behavior:
- Read the data directory: `process.env.MOCK_DATA_DIR` (resolved to an absolute path with
  `node:path`) if set, otherwise `path.join(process.cwd(), 'mock-data')`.
- Load these JSON files from that directory: `members.json`, `locations.json`, `products.json`,
  `images.json`, `offers.json`. Each file is a JSON array of rows whose property names are
  EXACTLY the Prisma field names of the corresponding model (see Spec 02 for the shapes).
- Use a single `PrismaClient` (from `@prisma/client`) — it connects via `DATABASE_URL` from the
  process environment.
- For each table, in this order: `deleteMany()` then `createMany({ data: <array> })`:
  - `members.json`      → `prisma.gR_ClubPrecios`
  - `locations.json`    → `prisma.gC_Almacenes`
  - `products.json`     → `prisma.iM_Productos_Presentacion`
  - `images.json`       → `prisma.iM_Imagenes_Productos`
  - `offers.json`       → `prisma.iA_ofertas_clusters`
- Print a summary line per table with the number of rows created.
- Always `await prisma.$disconnect()` at the end (and on error).

Note: `createMany` with the full row objects must work because the JSON rows contain exactly the
model fields — no extra keys, none missing.

## 3. Verification you MUST perform (and report the output of each)

Use a throwaway database in /tmp so you do not create files in the repo:

1. `npx prisma validate` — must succeed with the new schema.
2. `npx prisma generate` — must succeed.
3. Create your own tiny fixtures directory `/tmp/sa1-fixtures/` with the 5 JSON files (same
   file names as in `mock-data/`) containing at least 2 rows each in the shapes defined by
   Spec 02 (your fixture rows do NOT need to match the real dataset — this step only proves
   seed + schema + SQLite work together).
4. `DATABASE_URL="file:/tmp/sa1-verify.db" npx prisma db push --skip-generate` — must succeed.
5. `DATABASE_URL="file:/tmp/sa1-verify.db" MOCK_DATA_DIR=/tmp/sa1-fixtures node prisma/seed.js` —
   must succeed and print the row counts.
6. One-liner check with the generated client:
   `DATABASE_URL="file:/tmp/sa1-verify.db" node -e "import('@prisma/client').then(async m => { const p = new m.PrismaClient(); console.log('offers:', await p.iA_ofertas_clusters.count()); console.log('members:', await p.gR_ClubPrecios.count()); console.log('locations:', await p.gC_Almacenes.count()); console.log('products:', await p.iM_Productos_Presentacion.count()); console.log('images:', await p.iM_Imagenes_Productos.count()); await p.\$disconnect(); })"`
   — counts must equal the fixture sizes.
7. Clean up `/tmp/sa1-verify.db`.

Report at the end: files created/modified, and the output (or key lines) of each verification step.
