import { UseCurrentStore } from '../libs/AstroContext';
import {Dropdown} from 'react-bootstrap'

export function DropdownItemHelper() {
    // Gets the current locale from context
    // (we expect an I18nContextProvider to exists upper in the React component tree)
    const { Cve_Sucursal, Descripcion, Selected, DropdownPosition } = UseCurrentStore();
    
    return(
        <Dropdown.Item as="button">{Descripcion}</Dropdown.Item>
    );
}