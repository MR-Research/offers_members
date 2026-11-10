import express from 'express';
import { PrismaClient } from '@prisma/client';
import {config} from 'dotenv';
import { handler as ssrHandler } from './dist/server/entry.mjs';


config.apply();
let port = "8080"
const base = '/';
if (process.env.NODE_ENV === "development") {
    port = process.env.PORT_DEV;
} else if (process.env.NODE_ENV === "production") {
    port = process.env.PORT_PROD;
}
const app = express();
const prisma = new PrismaClient();


async function getData(cardID) {
    let memberId =  cardID;
    let rspns = {};
    let cardHolderData = await prisma.iA_ofertas_clusters.findMany({
        where: {
            NoTarjeta: memberId
        }
    });
    if (cardHolderData != undefined && cardHolderData.length > 0) { 
        // almacenar datos de usuario
        let defaultLocation = Array.from(new Set(cardHolderData.map(value => value.Cve_Sucursal)))[0];
        const myMap = new Map(cardHolderData);
        let userData = 
            {
                "cardID": cardHolderData.at(0).NoTarjeta,
                "defaultLocation": defaultLocation,
                "AvailableLocations": Array.from(new Set(cardHolderData.map(value => value.Cve_Sucursal)))
            }
        ;
        let userInfo = await prisma.gR_ClubPrecios.findFirst({
            select: {
                Nombre: true,
                A_Paterno: true,
                A_Materno: true,
                Genero: true
            },
            where: {
                Cve_Compa_ia: 1,
                NoTarjeta: memberId
            }
        });
        let StoreNames = await prisma.gC_Almacenes.findMany({
            select: {
                Cve_Sucursal: true,
                Descripcion: true
            },
            where: {
                Cve_Sucursal: {
                    in: userData.AvailableLocations,
                }
            }
        });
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
        // encontrar ofertas
        let cardHolderProductDealMeta = await prisma.iA_ofertas_clusters.findMany({
            select: {
                Cve_Sucursal: true,
                Cve_Producto: true,
                Porc_Descuento: true,
                Precio_Oferta: true,
                Precio_Normal: true,
                Cve_Presentacion: true
            },
            where: {
                NoTarjeta: memberId,
                Cve_Sucursal: {
                    in: userData.AvailableLocations
                }
            }
        });

        let productDetails = await prisma.iM_Productos_Presentacion.findMany({
            select: {
                Cve_Presentacion: true,
                Cve_Producto: true,
                Descripcion: true,
                Cantidad_Piezas: true,
                Contenido_Pieza: true,
                Factor_Conversion: true
            },
            where: {
                status: 'AC',
                Cve_Producto: {
                    in: cardHolderProductDealMeta.map(value => value.Cve_Producto),
                }
            }
        });        

        let productImages = await prisma.iM_Imagenes_Productos.findMany({
            select: {
                Cve_producto: true,
                URL_Imagen: true
            },
            where: {
                Cve_producto: {
                    in: cardHolderProductDealMeta.map(value => value.Cve_Producto)
                }
            }
        });

        cardHolderProductDealMeta.map(value => {
            value.Porc_Descuento = value.Porc_Descuento.toNumber();
            value.Precio_Oferta = value.Precio_Oferta.toNumber();
            value.Precio_Normal = value.Precio_Normal.toNumber();
        }
        );

        productDetails.map(value => {
            value.Cantidad_Piezas = value.Cantidad_Piezas.toNumber();
            value.Factor_Conversion = value.Factor_Conversion.toNumber();
        }
        );        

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
    // filtrar metodos GET
    if (req.method === 'GET') {
        let paramsURL = req.url.split("/");
        //console.log(paramsURL);
        if (paramsURL.length === 3 && paramsURL.includes("memberID") && !isNaN(paramsURL[2])) {
            locals = await getData(paramsURL[2]);          
        } 
    }

ssrHandler(req, res, next, locals);
});

app.listen(port, '127.0.0.1', () => {
    console.log(`Server is running on port ${port}`);
});