import { createContext, useContext, useEffect, useState } from "react";
import { addCartItem, deleteCartItem, fetchCart, updateCartItem } from "../services/catalogApi";
import { useAuthUser } from "./AuthContext";

// Shares the shopping cart with every page. Replaces Firestore.
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuthUser();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  let userId = null;
  if (user) {
    userId = user.id;
  }

  async function refreshCart() {
    try {
      setItems(await fetchCart());
      setError("");
    } catch (problem) {
      setError(problem.message);
    }
    setLoading(false);
  }

  // Load the cart after login, and empty it after logout.
  useEffect(function () {
    setItems([]);
    if (userId) {
      setLoading(true);
      refreshCart();
    }
  }, [userId]);

  async function addToCart(productId, size, quantity) {
    await addCartItem(productId, size, quantity);
    await refreshCart();
  }

  async function changeQuantity(itemId, quantity) {
    if (quantity <= 0) {
      await deleteCartItem(itemId);
    } else {
      await updateCartItem(itemId, quantity);
    }
    await refreshCart();
  }

  async function removeItem(itemId) {
    await deleteCartItem(itemId);
    await refreshCart();
  }

  let count = 0;
  let total = 0;
  items.forEach(function (item) {
    count += item.quantity;
    total += item.price * item.quantity;
  });

  const value = { items, count, total, loading, error, refreshCart, addToCart, changeQuantity, removeItem };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
