import {Container} from 'react-bootstrap';
import {Navbar, Form, Row, Col, Button, Nav} from 'react-bootstrap';
import { DropdownButton } from 'react-bootstrap';
import {Dropdown} from 'react-bootstrap'
import logo from '../assets/logo_gb.jpg';
import {setCurrentStoreValue, setCurrentStoreName, setSelectedProducts, setFilteredProducts} from './stores/dataStore'
import { useStore } from "@nanostores/react";
import { setCurrentPage } from './stores/dataStore';
import { currentStore, selectedProducts, filteredProducts } from './stores/dataStore';
import './TopBar.css'
function TopBar({dataParams}) {
    const filteredProdsGlobal = useStore(filteredProducts);
    const currentStoreValGlobal = useStore(currentStore);
    const selectedProdGlobal = useStore(selectedProducts);
    if (currentStoreValGlobal == -1) {
        let storeName = dataParams.locationData.find((element) => element.Cve_Sucursal === dataParams.userData.defaultLocation);  
        setCurrentStoreValue(storeName.Cve_Sucursal);
        setCurrentStoreName(storeName.Descripcion);        
    }
    return(
        <Navbar sticky="top" collapseOnSelect expand="lg" className="bg-body-tertiary">
            <Container>
                <Navbar.Brand href="#">
                    <img
                        alt=""
                        src={logo.src}
                        width="30"
                        height="30"
                        className="d-inline-block align-top"
                    />{' '}
                    Ofertas LGB
                </Navbar.Brand>
                <Navbar.Toggle aria-controls="responsive-navbar-nav" />
                <Navbar.Collapse id="responsive-navbar-nav" className="justify-content-end">
                <Nav className="me-auto">
                    <DropdownButton client:load id="dropdown-item-button" title="Seleccione una sucursal">
                        {dataParams.locationData.map((option, index) => {
                            return (
                                        <Dropdown.Item 
                                            onClick={(e) => {
                                                //console.log("Selected a store!")
                                                //console.log(e);
                                                let tableDataProcessed = [];
                                                dataParams.cardHolderProductDealMeta.map(value => {
                                                            //console.log(typeof value.Cve_Sucursal);
                                                            //console.log(typeof parseInt(e.target.dataset.value));
                                                            if (value.Cve_Sucursal === parseInt(e.target.dataset.value)){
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
                                                setFilteredProducts(undefined);
                                                setCurrentStoreName(e.target.textContent);
                                                //console.log("Store name: " + e.target.textContent);
                                                setCurrentStoreValue(e.target.dataset.value);                                                  
                                                setSelectedProducts(tableDataProcessed); 
                                                setCurrentPage(1);                                                                                              
                                            }} as="button" data-value={option.Cve_Sucursal}>
                                                {option.Descripcion}
                                        </Dropdown.Item>
                            );
                        })}                         
                    </DropdownButton>
                </Nav>
                <Nav>
                    <Form inline onSubmit={ (e) => {
                        e.preventDefault();
                        //console.log("Search button pressed");                        
                        const formData = new FormData(e.target),
                        formDataObj = Object.fromEntries(formData.entries())
                        //console.log(formDataObj['searchProducts'])
                        let tableDataProcessed = [];
                        //console.log(typeof formDataObj['searchProducts']);
                        //console.log(formDataObj['searchProducts'].length);
                        if (typeof formDataObj['searchProducts'] === "string" && formDataObj['searchProducts'].length > 0){                        
                        //console.log("TableData: ");
                        //console.log(selectedProdGlobal);
                        selectedProdGlobal.map(value => {
                                    //console.log("SelectedProducs:");
                                    //console.log(value);
                                    //console.log(typeof value.Cve_Sucursal);
                                    //console.log(typeof parseInt(e.target.dataset.value));
                                    if (value[2].toLowerCase().includes(formDataObj['searchProducts'].toLowerCase())) {
                                        //console.log("Found result");
                                        //console.log(value[2]);     
                                        //console.log("ProductDetails");
                                        //console.log({dataParams});                                   
                                        tableDataProcessed.push([
                                        value[0],
                                        value[1],
                                        value[2],                
                                        value[3],
                                        value[4],
                                        value[5],
                                        value[6]                          
                                        ]);
                                        
                                    }
                            }
                        ); 
                    }
                    setFilteredProducts(tableDataProcessed);
                    //console.log(filteredProdsGlobal);                    
                    }
                    }>
                        <Row>
                        <Col xs="auto">
                            <Form.Control
                            name="searchProducts"
                            type="text"
                            placeholder="Buscar productos..."
                            className=" mr-sm-2"
                            />
                        </Col>
                        <Col xs="auto">
                            <Button type="submit">Buscar</Button>
                        </Col>
                        </Row>
                    </Form>   
                </Nav>                 
                </Navbar.Collapse>                
            </Container>
        </Navbar>        
    );
}

export default TopBar;