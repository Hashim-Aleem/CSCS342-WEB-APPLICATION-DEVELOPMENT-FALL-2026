import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useCart } from "../context/CartContext";
import { catalogPlaceholderImage, handleCatalogImageError, money } from "../utils/store";

export default function Cart() {
  const { items, count, total, loading, error, changeQuantity, removeItem } = useCart();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Runs one cart action and shows an error if it fails.
  async function run(action) {
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (problem) {
      setMessage(problem.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <><Navbar solid /><div className="loading">Loading your bag...</div></>;

  return (
    <>
      <Navbar solid />
      <section className="cart-section">
        <div className="cart-header">
          <div>
            <p className="cart-eyebrow">Your Bag</p>
            <h1>Shopping Cart</h1>
            <p className="cart-intro">{count} {count === 1 ? "item" : "items"} ready for checkout</p>
          </div>
          <Link to="/collections" className="continue-btn">
            <i className="fa-solid fa-arrow-left" />
            Continue Shopping
          </Link>
        </div>

        {(message || error) && <p className="catalog-notice" role="alert">{message || error}</p>}
        {items.length === 0 ? (
          <div className="empty-cart">
            <i className="fa-solid fa-cart-shopping empty-icon" />
            <h2>Your Cart is Empty</h2>
            <p>Browse our latest collection and add your favourite products.</p>
            <Link to="/collections">Shop Now</Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="items-panel">
              <div className="cart-table-head">
                <span>Product</span>
                <span>Price</span>
                <span>Quantity</span>
                <span>Total</span>
                <span />
              </div>

              {items.map((item) => (
                <article className="cart-item" key={item.id}>
                  <div className="product-info">
                    <img src={item.image || catalogPlaceholderImage} onError={handleCatalogImageError} alt={item.name} />
                    <div className="product-details">
                      <h3>{item.name}</h3>
                      <p>{[item.color, item.size].filter(Boolean).join(" / ") || "Ready to ship"}</p>
                    </div>
                  </div>
                  <div className="item-price">{money(item.price)}</div>
                  <div className="quantity" aria-label={`Quantity for ${item.name}`}>
                    <button disabled={busy} onClick={() => run(() => changeQuantity(item.id, item.quantity - 1))} aria-label="Decrease quantity">-</button>
                    <span>{item.quantity}</span>
                    <button disabled={busy} onClick={() => run(() => changeQuantity(item.id, item.quantity + 1))} aria-label="Increase quantity">+</button>
                  </div>
                  <div className="item-total">{money(item.price * item.quantity)}</div>
                  <button className="remove-btn" disabled={busy} onClick={() => run(() => removeItem(item.id))} aria-label={`Remove ${item.name}`}>
                    <i className="fa-solid fa-xmark" />
                  </button>
                </article>
              ))}
            </div>

            <aside className="summary-card">
              <p className="summary-kicker">Order Summary</p>
              <h2>Cart Summary</h2>
              <div className="summary-row"><span>Total Items</span><span>{count}</span></div>
              <div className="summary-row"><span>Subtotal</span><span>{money(total)}</span></div>
              <div className="summary-row shipping"><span>Shipping</span><span>Free</span></div>
              <div className="summary-row discount"><span>Discount</span><span>{money(0)}</span></div>
              <div className="summary-divider" />
              <div className="summary-row total"><span>Grand Total</span><span>{money(total)}</span></div>
              <button id="checkoutBtn" onClick={() => navigate("/checkout")}>Proceed to Checkout</button>
              <p className="secure-note"><i className="fa-solid fa-lock" /> Secure checkout</p>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}
