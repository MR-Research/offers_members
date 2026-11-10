import { UseCurrentStore } from '../libs/AstroContext';

export function CurrentStore() {
    // Gets the current locale from context
    // (we expect an I18nContextProvider to exists upper in the React component tree)
    const { Cve_Sucursal, Descripcion } = UseCurrentStore();

    //console.log(Descripcion);
    
    return(
        <>
        {Descripcion}
        </>
    );
}