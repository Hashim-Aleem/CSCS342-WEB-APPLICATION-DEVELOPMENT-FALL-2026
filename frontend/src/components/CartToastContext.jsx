import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

const CartToastContext = createContext(null);

export function CartToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const toastIdRef = useRef(0);

  const showCartToast = useCallback((details) => {
    toastIdRef.current += 1;
    setToast({ ...details, id: toastIdRef.current });
  }, []);

  const clearCartToast = useCallback((id) => {
    setToast((currentToast) => currentToast?.id === id ? null : currentToast);
  }, []);

  const value = useMemo(() => ({ toast, showCartToast, clearCartToast }), [toast, showCartToast, clearCartToast]);

  return <CartToastContext.Provider value={value}>{children}</CartToastContext.Provider>;
}

export function useCartToast() {
  const context = useContext(CartToastContext);
  if (!context) throw new Error("useCartToast must be used inside CartToastProvider.");
  return context;
}
