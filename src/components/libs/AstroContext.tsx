import React from "react";
import { createContext, useContext } from "./AstroReactContext";
import { currentStore } from "../stores/dataStore";

interface CurrentStoreContextType {
  Cve_Sucursal: number;
  Descripcion: string;
  Selected: boolean;
  DropdownPosition: number;
}

const defaultContext = [{ 
  Cve_Sucursal: 0,
  Descripcion: "Seleccione una sucursal para ver sus ofertas...",
  Selected: false,
  DropdownPosition: -1

}];

// Initialize a context
export const InitContext = createContext<CurrentStoreContextType[]>(
  defaultContext
  //  ***
  // 🔨 PRACTICE HERE:
  //    We need to pass a singleton store that will act
  //    as the context value holder
  // ***
  , currentStore
);

// Setup the context to be consumed by child or grand-child
export const SetupContextProvider = ({
  Cve_Sucursal,
  Descripcion,
  Selected,
  DropdownPosition,
  children,
}: CurrentStoreContextType & { children: React.ReactNode }) => {
  return (
    <InitContext.Provider value={{ Cve_Sucursal, Descripcion, Selected, DropdownPosition }}>{children}</InitContext.Provider>
  );
};

// Consume the context from a child or grand-child
export const UseCurrentStore = () => {
  const ret = useContext(InitContext);
  //console.log("UseCurrentStore: " + ret)
  return ret;
};