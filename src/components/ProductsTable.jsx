import { useStore } from "@nanostores/react";
import DataTable from 'datatables.net-react';
import DT from 'datatables.net-bs5';
import languageES from 'datatables.net-plugins/i18n/es-MX.mjs';
import 'datatables.net-responsive-bs5';
import {Container} from 'react-bootstrap';
import {Row} from 'react-bootstrap';
import ProductImage from './ProductImage';
import { selectedProducts } from './stores/dataStore';
import { setSelectedProducts } from "./stores/dataStore";

DataTable.use(DT);

function Widget ({dataParams}) {  
    const storeNameGlobal = useStore(selectedProducts); 
    if (storeNameGlobal === undefined) {
        let tableDataProcessed = [];
        //console.log("storeNameGlobal: " + storeNameGlobal);        
        let storeName = dataParams.locationData.find((element) => element.Cve_Sucursal === dataParams.userData.defaultLocation);
        dataParams.cardHolderProductDealMeta.map(value => {
                    //console.log(typeof value.Cve_Sucursal);
                    //console.log(typeof storeName.Cve_Sucursal);
                    if (value.Cve_Sucursal === storeName.Cve_Sucursal){
                        tableDataProcessed.push([
                        dataParams.productImages.find((val, index, array) => {
                            return value.Cve_Producto === val.Cve_producto;
                        }),
                        value.Cve_Producto,
                        dataParams.productDetails.find((val, index, array) => {
                            return value.Cve_Producto === val.Cve_Producto;
                        }).Descripcion,                
                        "$" + value.Precio_Normal,
                        value.Porc_Descuento + "%",
                        "$" + value.Precio_Oferta,
                        value.Cve_Sucursal                          
                        ]);
                    }
            }
        );
        setSelectedProducts(tableDataProcessed);                                                                                         
    }
    return(
    <DataTable 
        options={{
            responsive: true,
            language: languageES,
            
        }} 
        slots={{
            0: (data, row) => {
                //console.log(row);
                <Container>
                    <Row>
                        <ProductImage rowParams={row}/>
                    </Row>
                </Container>  
            }
        }}        
        data={storeNameGlobal} 
        className="display">
        <thead>
            <tr>
                <th>Imagen</th>
                <th>Cve del producto</th>
                <th>Descripción</th>                
                <th>Precio Normal</th>
                <th>Descuento</th>
                <th>Precio Oferta</th>
                <th>Sucursal</th>
            </tr>
        </thead>
    </DataTable>    
    );
};

export default Widget; 