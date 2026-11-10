import {Container} from 'react-bootstrap';
import {Navbar} from 'react-bootstrap';
import {Pagination} from 'react-bootstrap';
import { useStore } from '@nanostores/react';
import { useEffect, useRef } from 'react';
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
    const hydrated = useRef(false);

    // Initial pagination derived from the island's SSR props: identical for the server
    // render and the client hydration render (the nano stores start empty in every React
    // root and another island may set them at any moment — deriving from them makes the
    // first render race-dependent → hydration mismatch).
    const initialTotal = dataParams?.cardHolderProductDealMeta?.length ?? 0;
    const initialPages = initialTotal > 0
        ? (initialTotal % 10 > 0 ? Math.ceil(initialTotal / 10) : Math.floor(initialTotal / 10))
        : 0;

    // One-time sync of the shared atom AFTER mount (i.e. after the hydration commit).
    // Never during the render pass: a store mutation during render reaches this
    // component's own useStore subscription while hydration is in progress — React 19
    // then aborts the hydration and client-renders the entire root, leaving the adopted
    // server DOM in place (duplicated navbar).
    useEffect(() => {
        if (totalPages.get() !== initialPages) setTotalPages(initialPages);
        hydrated.current = true;
    }, []);

    // Values shown while the island is not interactive yet (SSR + hydration pass):
    // the deterministic props-derived ones. Afterwards: the shared atom, kept in sync
    // by the store-driven logic below (and by the TopBar store switch).
    const totalPagesShown = hydrated.current ? totalPagesGlobal : initialPages;
    const shownTotal = hydrated.current
        ? ((filteredProdsGlobal === undefined || filteredProdsGlobal.length === 0)
            ? (selectedProdGlobal?.length ?? 0) : filteredProdsGlobal.length)
        : initialTotal;

    // Store-driven pagination updates — only once the island is interactive.
    if (hydrated.current) {
        if(filteredProdsGlobal === undefined || filteredProdsGlobal.length === 0){
                    if (selectedProdGlobal != undefined) {
                        if(selectedProdGlobal.length%10 > 0) {
                            setTotalPages(Math.ceil(selectedProdGlobal.length/10));
                        } else {
                            setTotalPages(Math.floor(selectedProdGlobal.length/10));
                        }        
                    }      
    } else {
        if ( filteredProdsGlobal != undefined ) {
            if(filteredProdsGlobal.length > 0 && filteredProdsGlobal.length%10 > 0) {
                setTotalPages(Math.ceil(filteredProdsGlobal.length/10));
            } else {
                setTotalPages(Math.floor(filteredProdsGlobal.length/10));
            }
        }
    }
    }
    if (totalPagesShown > 0) {
    return(
        <Navbar sticky="bottom" className="bg-body-tertiary navbar-expand">
            <Container>
                <Navbar.Collapse className="justify-content-center">
                        <h6>
                            <p>Productos encontrados&nbsp;&nbsp;
                            <Badge bg="secondary">
                                {shownTotal}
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
                            { totalPagesShown ? (currentPageGlobal == totalPagesShown ?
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
                            {totalPagesShown? (currentPageGlobal < totalPagesShown ? <Pagination.Ellipsis /> : null) :  null}
                            { totalPagesShown ? (currentPageGlobal < totalPagesShown ?
                                <Pagination.Item onClick={() => {
                                   setCurrentPage(totalPagesShown); 
                                }}>
                                {totalPagesShown?totalPagesShown:1}
                                </Pagination.Item> : null
                                ) : null
                            }
                            { totalPagesShown? (currentPageGlobal < totalPagesShown ?
                                <Pagination.Next onClick={() => {
                                //console.log("Next clicked");
                                setCurrentPage(currentPageGlobal + 1);
                                }
                                } /> : null) : null
                            }
                            { totalPagesShown? (currentPageGlobal < totalPagesShown ?
                                <Pagination.Last onClick={() => {
                                   setCurrentPage(totalPagesShown);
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
