import { createContext, useContext } from 'react';

const StoreContext = createContext(null);

export const storeConfig = Object.freeze({
  brand: 'ROXR',
  currency: 'INR',
  locale: 'en-IN',
  adminPath: '/admin.html',
});

export function StoreProvider({ children }) {
  return <StoreContext.Provider value={storeConfig}>{children}</StoreContext.Provider>;
}

export function useStoreConfig() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStoreConfig must be used inside StoreProvider');
  return store;
}
