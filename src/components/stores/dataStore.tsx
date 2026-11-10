import { atom } from 'nanostores';

export const currentStore = atom(-1);
export const currentStoreName = atom("Cargando...");
export const selectedProducts = atom();
export const filteredProducts = atom();
export const currentPage = atom(1);
export const totalPages = atom();
export const showTosModal = atom();

export function setCurrentStoreValue(newValue){
    currentStore.set(newValue);
}

export function setCurrentStoreName(newValue) {
    currentStoreName.set(newValue);
}

export function setSelectedProducts(newValue) {
    selectedProducts.set(newValue);
}

export function setFilteredProducts(newValue) {
    filteredProducts.set(newValue);
}

export function setCurrentPage(newValue) {
    currentPage.set(newValue);
}

export function setTotalPages(newValue) {
    totalPages.set(newValue);
}

export function setTosValue(newValue) {
    showTosModal.set(newValue);
}