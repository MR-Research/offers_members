import {Card} from 'react-bootstrap';
import { useEffect, useRef, useState } from 'react';
import { currentStoreName } from './stores/dataStore';
function Widget ({dataParams}) {   
    const [storeName, setStoreName] = useState("Cargando...");
    const hydrated = useRef(false);
    useEffect(() => {
        hydrated.current = true;
        // Island hydration order is network-dependent: the TopBar island sets the store
        // during its first client render. If it runs BEFORE this island subscribes, the
        // atom emission is lost (nanostores only notifies on value changes) and the card
        // would stay "Cargando..." forever. Read the atom's current value on mount to
        // cover both orderings, then follow live updates (store switch dropdown).
        setStoreName(currentStoreName.get());
        return currentStoreName.listen((value) => setStoreName(value));
    }, []);
    // The store value is only trusted after the island's mount. During the SSR pass and
    // during the client hydration pass the nano store state is NOT comparable between the
    // two (server-side island passes share one store module; client-side island roots start
    // fresh and another island may set the store at any moment) — using it there makes the
    // server/client first renders race-dependent → hydration mismatch.
    const shownStoreName = hydrated.current ? storeName : "Cargando...";
    return(
        <Card className="text-center">
        <Card.Header>
            {`Bienvenido! ${dataParams.userData.userInfo.Nombre}.`}
        </Card.Header>
        <Card.Body>
            <Card.Title>Conoce las mejores ofertas para ti en la sucursal:</Card.Title>
            <Card.Text>
                {shownStoreName}
            </Card.Text>
        </Card.Body>
        </Card>        
    );
};

export default Widget;
