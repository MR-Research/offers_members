import {Container} from 'react-bootstrap';
import {Navbar} from 'react-bootstrap';
import {Pagination} from 'react-bootstrap';
import { useStore } from '@nanostores/react';
import {Badge} from 'react-bootstrap';
import { selectedProducts, filteredProducts, currentPage, totalPages } from './stores/dataStore';
import { setCurrentPage } from './stores/dataStore';
import { setTotalPages } from './stores/dataStore';
import './BottomBar.css'
 
function BottomBar({dataParams}) { 
    const filteredProdsGlobal = useStore(filteredProducts);
    const selectedProdGlobal = useStore(selectedProducts);
    const currentPageGlobal = useStore(currentPage);
    const totalPagesGlobal = useStore(totalPages);
    
    if(filteredProdsGlobal === undefined || filteredProdsGlobal.length === 0){
                    if (selectedProdGlobal != undefined) {
                        if(selectedProdGlobal.length%10 > 0) {
                            setTotalPages(Math.ceil(selectedProdGlobal.length/10));
                        } else {
                            setTotalPages(Math.floor(selectedProdGlobal.length/10));
                        }        
                    }      
    } else {
        if (filteredProdsGlobal != undefined) {
            if(filteredProdsGlobal.length > 0 && filteredProdsGlobal.length%10 > 0) {
                setTotalPages(Math.ceil(filteredProdsGlobal.length/10));
            } else {
                setTotalPages(Math.floor(filteredProdsGlobal.length/10));
            }
        }
    }
    //console.log("filteredProdsGlobal " + filteredProdsGlobal);
    //console.log("selectedProdGlobal " + selectedProdGlobal);
    //console.log("currentPageGlobal " + currentPageGlobal);
    //console.log("totalPagesGlobal " + totalPagesGlobal);
    if (totalPagesGlobal != undefined && totalPagesGlobal > 0) {
    return(
        <Navbar sticky="bottom" className="bg-body-tertiary navbar-expand">
            <Container>
                <Navbar.Collapse className="justify-content-center">
                        <h6>
                            <p>Productos encontrados&nbsp;&nbsp;
                            <Badge bg="secondary">
                                {
                                    (filteredProdsGlobal === undefined || filteredProdsGlobal.length === 0) ?
                                    selectedProdGlobal.length : filteredProdsGlobal.length
                                }
                            </Badge>
                            </p>
                        </h6>                                                          
                </Navbar.Collapse>      
                <Navbar.Collapse className="justify-content-center">                      
                        <Pagination>
                            { currentPageGlobal > 1 ?
                                <Pagination.First onClick={() => {
                                //console.log("First clicked");
                                setCurrentPage(1);
                                }
                                } /> : null
                            }
                            { currentPageGlobal > 1 ? 
                                <Pagination.Prev onClick={() => {
                                    //console.log("Prev clicked");
                                    setCurrentPage(currentPageGlobal - 1);
                                }
                               }/> : null
                            }
                            { totalPagesGlobal ? (currentPageGlobal == totalPagesGlobal ?
                                <Pagination.Item onClick={() => {
                                   setCurrentPage(1); 
                                }}>
                                {1}
                                </Pagination.Item> : null
                                ) : null
                            }                            
                            {currentPageGlobal > 1 ? <Pagination.Ellipsis /> : null}
                            <Pagination.Item active>
                                {currentPageGlobal}
                            </Pagination.Item>
                            {totalPagesGlobal? (currentPageGlobal < totalPagesGlobal ? <Pagination.Ellipsis /> : null) :  null}
                            { totalPagesGlobal ? (currentPageGlobal < totalPagesGlobal ?
                                <Pagination.Item onClick={() => {
                                   setCurrentPage(totalPagesGlobal); 
                                }}>
                                {totalPagesGlobal?totalPagesGlobal:1}
                                </Pagination.Item> : null
                                ) : null
                            }
                            { totalPagesGlobal? (currentPageGlobal < totalPagesGlobal ?
                                <Pagination.Next onClick={() => {
                                //console.log("Next clicked");
                                setCurrentPage(currentPageGlobal + 1);
                                }
                                } /> : null) : null
                            }
                            { totalPagesGlobal? (currentPageGlobal < totalPagesGlobal ?
                                <Pagination.Last onClick={() => {
                                //console.log("Last clicked");
                                setCurrentPage(totalPagesGlobal);
                                }
                                } /> : null) : null
                            }
                        </Pagination>                                    
                </Navbar.Collapse>                           
            </Container>
        </Navbar>        
    );
    }
    else {
        return(null);
    }
}

export default BottomBar;