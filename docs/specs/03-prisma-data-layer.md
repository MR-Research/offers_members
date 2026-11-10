# Spec 03 — Prisma (SQLite) data backend + backend facade

Implemented by the **main agent** (integrator). Documented here so all sub-agents share one view
of the data-layer contract.

## File ownership (main agent)

- `lib/data/prismaData.js`
- `lib/data/index.js`
- `server.js` (refactor of `getData`)
- `src/pages/404.astro` (new — target of `Astro.rewrite("/404")`)
- `.gitignore` additions

## `lib/data/prismaData.js`

Same API as `lib/data/mockData.js` (Spec 02 §2), backed by `@prisma/client` (SQLite via
`DATABASE_URL`). One shared `PrismaClient` instance (lazy — the constructor does not open a
connection). All functions async:

- `findOffers({ memberId, sucursales })` → `iA_ofertas_clusters.findMany` with
  `where: { NoTarjeta: memberId, ...(sucursales ? { Cve_Sucursal: { in: sucursales } } : {}) }`
- `findMember({ memberId })` → `gR_ClubPrecios.findFirst({ where: { NoTarjeta: memberId } })`
- `findLocations({ sucursales })` → `gC_Almacenes.findMany({ where: { Cve_Sucursal: { in: sucursales } } })`
- `findProductDetails({ productos })` →
  `iM_Productos_Presentacion.findMany({ where: { status: 'AC', Cve_Producto: { in: productos } } })`
- `findProductImages({ productos })` →
  `iM_Imagenes_Productos.findMany({ select: { Cve_producto: true, URL_Imagen: true }, where: { Cve_producto: { in: productos } } })`
- `close()` → `prisma.$disconnect()`

SQLite returns plain JS numbers for `Float` columns, so no `.toNumber()` conversion is needed
anywhere (the old Decimal-based conversion in `server.js` is removed).

## `lib/data/index.js` — facade

```js
import * as mockData from './mockData.js';
import * as prismaData from './prismaData.js';

export const activeBackend = process.env.DATA_SOURCE === 'prisma' ? prismaData : mockData;
export const activeBackendName = process.env.DATA_SOURCE === 'prisma' ? 'prisma' : 'mock';
export const findOffers = activeBackend.findOffers;
export const findMember = activeBackend.findMember;
export const findLocations = activeBackend.findLocations;
export const findProductDetails = activeBackend.findProductDetails;
export const findProductImages = activeBackend.findProductImages;
```

Default backend is **mock** (the app runs with no database at all); `DATA_SOURCE=prisma`
switches to the SQLite/Prisma backend.

## `server.js` refactor

`getData(cardID)` keeps the exact same response shape consumed by the Astro pages
(`rspns.productDealData = { userData, cardHolderProductDealMeta, productDetails, productImages,
locationData }`, or `{ Error: 'Invalid Card ID' }`):

- `cardHolderData = await findOffers({ memberId: cardID })`
- `userData = { cardID: first row's NoTarjeta, defaultLocation: first unique Cve_Sucursal (rows
  are sorted, so the smallest store with offers), AvailableLocations: unique Cve_Sucursal list }`
- `userInfo = await findMember({ memberId: cardID })`
- `storeNames = await findLocations({ sucursales: userData.AvailableLocations })`
- `locationData = storeNames deduplicated by Cve_Sucursal preserving first-seen order`
  (same reduce as before)
- `cardHolderProductDealMeta = await findOffers({ memberId: cardID, sucursales: userData.AvailableLocations })`
- `productDetails = await findProductDetails({ productos: unique Cve_Producto of cardHolderProductDealMeta })`
- `productImages = await findProductImages({ productos: same product list })`
- Remove the dead `new Map(cardHolderData)` line (it throws on object rows) and all `.toNumber()`
  calls (Float columns are already numbers).
- Port handling: development port `process.env.PORT_DEV ?? '4100'` (production keeps PORT_PROD).

Everything else in `server.js` (express static, middleware routing, Astro handler) is unchanged.
