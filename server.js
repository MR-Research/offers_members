import express from 'express';
import { config } from 'dotenv';
import { handler as ssrHandler } from './dist/server/entry.mjs';
import {
  findOffers,
  findMember,
  findLocations,
  findProductDetails,
  findProductImages,
  close as closeData,
  activeBackendName,
} from './lib/data/index.js';


config.apply();
let port = "8080"
const base = '/';
if (process.env.NODE_ENV === "development") {
    port = process.env.PORT_DEV ?? "4100";
} else if (process.env.NODE_ENV === "production") {
    port = process.env.PORT_PROD ?? "8080";
}
const app = express();

// Data backends (docs/specs/03-prisma-data-layer.md):
//   DATA_SOURCE=mock   → JSON sample data (mock-data/*.json) — default, no database needed
//   DATA_SOURCE=prisma → PostgreSQL database via Prisma ORM (DATABASE_URL, seed: `npm run db:seed`)

async function getData(cardID) {
    let memberId =  cardID;
    let rspns = {};
    // All offers assigned to this member card
    let cardHolderData = await findOffers({ memberId });
    if (cardHolderData != undefined && cardHolderData.length > 0) {
        // store member data (rows are sorted by store, so the first store with offers is the default)
        let uniqueStores = [...new Set(cardHolderData.map(value => value.Cve_Sucursal))].sort((a, b) => a - b);
        const userData =
            {
                "cardID": cardHolderData.at(0).NoTarjeta,
                "defaultLocation": uniqueStores[0],
                "AvailableLocations": uniqueStores
            }
        ;
        let userInfo = await findMember({ memberId });
        let StoreNames = await findLocations({ sucursales: userData.AvailableLocations });
        userData.userInfo = userInfo;
        let obtainedLocations = [];
        let locationData = Object.values(
            StoreNames.reduce((r, o) => {
            if (!obtainedLocations.includes(o.Cve_Sucursal)) {
                obtainedLocations.push(o.Cve_Sucursal);
                r[o.Cve_Sucursal] = o;
            }
            return r;
            }, {})
        );
        // find the member's offers at their available stores
        let cardHolderProductDealMeta = await findOffers({ memberId, sucursales: userData.AvailableLocations });
        let productCodes = [...new Set(cardHolderProductDealMeta.map(value => value.Cve_Producto))];

        let productDetails = await findProductDetails({ productos: productCodes });

        let productImages = await findProductImages({ productos: productCodes });

        // The simplified schema uses plain Float (double precision) columns, so Prisma returns
        // plain JS numbers — no Decimal .toNumber() conversion is needed anymore.

        rspns.productDealData = {
            userData,
            cardHolderProductDealMeta,
            productDetails,
            productImages,
            locationData
        };

        return(rspns);
    } else {
        return({
            "Error": "Invalid Card ID"
        });
    }

};

app.use(base, express.static('dist/client/'));
await app.use(async (req, res, next) => {
    let locals = [];
    // filter GET methods
    if (req.method === 'GET') {
        let paramsURL = req.url.split("/");
        if (paramsURL.length === 3 && paramsURL.includes("memberID") && !isNaN(paramsURL[2])) {
            locals = await getData(paramsURL[2]);
        }
    }

    ssrHandler(req, res, next, locals);
});

app.listen(port, '127.0.0.1', () => {
    console.log(`Server is running on port ${port} (DATA_SOURCE=${activeBackendName})`);
});

process.on('SIGTERM', async () => {
    await closeData();
    process.exit(0);
});
