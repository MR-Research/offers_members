import {Row, Col, Card} from 'react-bootstrap';
import { useEffect, useMemo } from 'react';
import ProductImage from './ProductImage';
import { selectedProducts } from './stores/dataStore';
import { setSelectedProducts } from "./stores/dataStore";
import { filteredProducts } from './stores/dataStore';
import { useStore } from "@nanostores/react";
import { currentPage } from './stores/dataStore';

function Widget ({dataParams}) { 
    const selectedProdGlobal = useStore(selectedProducts); 
    const filteredProdsGlobal = useStore(filteredProducts);  
    const currentPageGlobal = useStore(currentPage);

    // Pure computation from the island's SSR props: the product table for the member's
    // default store. Kept independent of the nano stores on purpose: calling
    // setSelectedProducts() DURING render would push an update into this component's own
    // useStore subscription mid-hydration — React 19 then aborts the hydration and
    // client-renders the entire root, leaving the adopted server DOM in place
    // (duplicated grid). The table is derived from props for BOTH the server render and
    // the client hydration render, so they match exactly.
    const tableDataProcessed = useMemo(() => {
        let table = [];
        let storeName = dataParams.locationData.find((element) => element.Cve_Sucursal === dataParams.userData.defaultLocation);
        dataParams.cardHolderProductDealMeta.map(value => {
            if (value.Cve_Sucursal === storeName.Cve_Sucursal){
                table.push([
                dataParams.productImages.find((val, index, array) => {
                    return value.Cve_Producto === val.Cve_producto;
                }),
                value.Cve_Producto,
                dataParams.productDetails.find((val, index, array) => {
                    return value.Cve_Producto === val.Cve_Producto;
                })?.Descripcion,
                "$" + value.Precio_Normal,
                value.Porc_Descuento + "%",
                "$" + value.Precio_Oferta,
                value.Cve_Sucursal                          
                ]);
            }
        });
        return table;
    }, [dataParams]);

    // Sync the shared store AFTER mount (outside the render pass): TopBar/BottomBar
    // subscribe to it. On initial load the value is identical to the already-rendered
    // table, so the write is a no-op for them (nanostores skips identical values).
    useEffect(() => {
        if (selectedProdGlobal === undefined) {
            setSelectedProducts(tableDataProcessed);
        }
    }, [tableDataProcessed]);

    // Rows rendered by this island: the shared store when another island (the TopBar
    // store switch) has populated it, otherwise the props-derived table (initial load:
    // identical on server and client → clean hydration).
    const rows = selectedProdGlobal ?? tableDataProcessed;

    if (filteredProdsGlobal === undefined || filteredProdsGlobal.length === 0){
    return(
    <Row>
        {
            rows.map(function(value, index) {
                if (index <= ((currentPageGlobal*10)-1) && index >= (((currentPageGlobal*10)-1)-9)){
                return(
                <Col className='col-lg-2 col-md-3 col-sm-4 col-6 d-flex'>
                    <Card className='w-100 my-2 shadow-2-strong'>
                        <ProductImage rowParams={value}/>
                        <Card.Body className='d-flex flex-column'>
                            <div className='d-flex flex-row'>
                                <h5 className='mb-1 me-1'>
                                    {value[5]}
                                </h5>
                                <span className='text-danger'>
                                    <s>{value[3]}</s>
                                </span>
                            </div>
                            <Card.Text><h9>{value[2]}</h9></Card.Text>
                            <Card.Footer className='d-flex align-items-end pt-3 px-0 pb-0 mt-auto'>
                                <h7>Descuento: {value[4]}</h7>
                            </Card.Footer>
                        </Card.Body>
                    </Card>
                </Col>
                );}
            }
            )
        }
        
    </Row>
    );
    } else {
        return (
            <Row>
                {
                    filteredProdsGlobal.map(function(value, index) {
                        if (index <= ((currentPageGlobal*10)-1) && index >= (((currentPageGlobal*10)-1)-9)){
                        return(
                        <Col className='col-lg-2 col-md-3 col-sm-4 col-6 d-flex'>
                            <Card className='w-100 my-2 shadow-2-strong'>
                                <ProductImage rowParams={value}/>
                                <Card.Body className='d-flex flex-column'>
                                    <div className='d-flex flex-row'>
                                        <h5 className='mb-1 me-1'>
                                            {value[5]}
                                        </h5>
                                        <span className='text-danger'>
                                            <s>{value[3]}</s>
                                        </span>
                                    </div>
                                    <Card.Text><h9>{value[2]}</h9></Card.Text>
                                    <Card.Footer className='d-flex align-items-end pt-3 px-0 pb-0 mt-auto'>
                                        <h7>Descuento: {value[4]}</h7>
                                    </Card.Footer>
                                </Card.Body>
                            </Card>
                        </Col>
                        );}
                    }
                    )
                }
                
            </Row>            
        );
    }
}

export default Widget;
