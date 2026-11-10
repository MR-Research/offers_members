import {Card} from 'react-bootstrap';
import { useStore } from "@nanostores/react";
import { currentStoreName } from './stores/dataStore';
function Widget ({dataParams}) {   
    const storeNameGlobal = useStore(currentStoreName);
    return(
        <Card className="text-center">
        <Card.Header>
            Bienvenido! {dataParams.userData.userInfo.Nombre}.
        </Card.Header>
        <Card.Body>
            <Card.Title>Conoce las mejores ofertas para ti en la sucursal:</Card.Title>
            <Card.Text>
                {storeNameGlobal}
            </Card.Text>
        </Card.Body>
        </Card>        
    );
};

export default Widget;