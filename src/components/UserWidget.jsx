import {Card} from 'react-bootstrap';
import { useStore } from "@nanostores/react";
import { useEffect, useRef } from 'react';
import { currentStoreName } from './stores/dataStore';
function Widget ({dataParams}) {   
    const storeNameGlobal = useStore(currentStoreName);
    const hydrated = useRef(false);
    useEffect(() => { hydrated.current = true; }, []);
    // The store value is only trusted after the island's mount. During the SSR pass and
    // during the client hydration pass the nano store state is NOT comparable between the
    // two (server-side island passes share one store module; client-side island roots start
    // fresh and another island may set the store at any moment) — using it there makes the
    // server/client first renders race-dependent → hydration mismatch.
    const storeName = hydrated.current ? storeNameGlobal : "Cargando...";
    return(
        <Card className="text-center">
        <Card.Header>
            {`Bienvenido! ${dataParams.userData.userInfo.Nombre}.`}
        </Card.Header>
        <Card.Body>
            <Card.Title>Conoce las mejores ofertas para ti en la sucursal:</Card.Title>
            <Card.Text>
                {storeName}
            </Card.Text>
        </Card.Body>
        </Card>        
    );
};

export default Widget;