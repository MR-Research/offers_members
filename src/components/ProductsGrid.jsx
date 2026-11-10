import {Row, Col, Card} from 'react-bootstrap';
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
    if (selectedProdGlobal === undefined) {
        let tableDataProcessed = [];
        //console.log("storeNameGlobal: " + selectedProdGlobal);        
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
    //console.log("Store before return:");
    //console.log(storeNameGlobal);
    //console.log("Filtered products: " + filteredProdsGlobal);
    if (filteredProdsGlobal === undefined || filteredProdsGlobal.length === 0){
    return(
    <Row>
        {
            selectedProdGlobal.map(function(value, index) {
                //console.log("Store in map:");
                //console.log(value[1]);
                if (index <= ((currentPageGlobal*10)-1) && index >= (((currentPageGlobal*10)-1)-9)){
                    //console.log(currentPageGlobal);
                return(
                <Col className='col-lg-2 col-md-3 col-sm-4 col-6 d-flex'>
                    <Card className='w-100 my-2 shadow-2-strong'>
                        <ProductImage rowParams={value}/>
                        <Card.Body className='d-flex flex-column'>
                            <div className='d-flex flex-row'>
                                <h5 mb-1 me-1>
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
                        //console.log("Store in map:");
                        //console.log(value[1]);
                        if (index <= ((currentPageGlobal*10)-1) && index >= (((currentPageGlobal*10)-1)-9)){
                            //console.log(currentPageGlobal);
                        return(
                        <Col className='col-lg-2 col-md-3 col-sm-4 col-6 d-flex'>
                            <Card className='w-100 my-2 shadow-2-strong'>
                                <ProductImage rowParams={value}/>
                                <Card.Body className='d-flex flex-column'>
                                    <div className='d-flex flex-row'>
                                        <h5 mb-1 me-1>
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