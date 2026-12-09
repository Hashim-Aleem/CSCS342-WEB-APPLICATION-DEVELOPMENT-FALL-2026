import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useAuthUser } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { checkoutCart } from "../services/catalogApi";
import { catalogPlaceholderImage, handleCatalogImageError, money, PAKISTAN_CITIES } from "../utils/store";

export default function Checkout() {
  const { user, profile, saveProfile } = useAuthUser();
  const navigate = useNavigate();
  const { items, count, total, loading, refreshCart } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", city: "", address: "" });

  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      name: current.name || profile?.name || "",
      email: user.email || profile?.email || "",
      phone: current.phone || profile?.phone || "",
      city: current.city || profile?.city || "",
      address: current.address || profile?.address || "",
    }));
  }, [user, profile]);

  function changeField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function placeOrder(event) {
    event.preventDefault();
    if (!user || !items.length || submitting) return;
    const customer = {
      name: form.name.trim(),
      email: user.email,
      phone: form.phone.trim(),
      city: form.city.trim(),
      address: form.address.trim(),
    };
    if (!customer.name || !customer.email || !customer.phone || !customer.city || !customer.address) {
      setMessage("Complete every delivery field before placing your order.");
      return;
    }
    if (!/^03\d{9}$/.test(customer.phone)) {
      setMessage("Enter an 11-digit Pakistani mobile number starting with 03.");
      return;
    }

    if (customer.address.length < 10) {
      setMessage("Enter your complete address (at least 10 characters).");
      return;
    }

    setSubmitting(true);
    setMessage("");
    try {
      const order = await checkoutCart(customer);
      try {
        // Remember the delivery details for next time. The name is left out, because
        // an order for someone else must not rename this account.
        await saveProfile({ phone: customer.phone, city: customer.city, address: customer.address });
      } catch (error) {
        // The order is already placed, so this is not important.
      }
      navigate("/profile/orders", { state: { orderNumber: order.orderNumber } });
      refreshCart();
    } catch (error) {
      const fields = error.fields || {};
      const fieldError = fields.name || fields.phone || fields.city || fields.address;
      setMessage(fieldError ? fieldError[0] : error.message || "We could not place your order. Please try again.");
      setSubmitting(false);
    }
  }

  if (!loading && !items.length && !submitting) {
    return <><Navbar solid /><main className="checkout-page"><section className="checkout-empty"><i className="fa-solid fa-bag-shopping" /><h1>Your bag is empty</h1><p>Add pieces to your bag before checking out.</p><Link to="/collections" className="checkout-secondary-action">Browse collections</Link></section></main></>;
  }

  return (
    <><Navbar solid /><main className="checkout-page">
      <header className="checkout-header">
        <div><p className="checkout-eyebrow">Secure checkout</p><h1>Delivery details</h1><p>Confirm where you would like your order delivered.</p></div>
        <Link to="/cart" className="checkout-back"><i className="fa-solid fa-arrow-left" />Back to bag</Link>
      </header>
      {loading ? <div className="checkout-loading">Loading your bag...</div> : <div className="checkout-layout">
        <form className="checkout-form-card" noValidate onSubmit={placeOrder}>
          <div className="checkout-card-heading"><div><p className="checkout-eyebrow">Contact and delivery</p><h2>Your details</h2></div><i className="fa-solid fa-location-dot" aria-hidden="true" /></div>
          <div className="checkout-fields">
            <label htmlFor="checkout-name">Full name<input id="checkout-name" name="name" value={form.name} onChange={changeField} autoComplete="name" required /></label>
            <label htmlFor="checkout-email">Email address<input id="checkout-email" name="email" type="email" value={form.email} readOnly autoComplete="email" aria-describedby="checkout-email-note" required /></label>
            <small id="checkout-email-note">This is the email for your account.</small>
            <label htmlFor="checkout-phone">Phone number<input id="checkout-phone" name="phone" type="tel" value={form.phone} onChange={changeField} autoComplete="tel" inputMode="numeric" pattern="03[0-9]{9}" minLength="11" maxLength="11" placeholder="03XXXXXXXXX" title="Use an 11-digit Pakistani mobile number starting with 03" required /></label>
            <label htmlFor="checkout-city">City<select id="checkout-city" name="city" value={form.city} onChange={changeField} autoComplete="address-level2" required><option value="" disabled>Select your city</option>{form.city && !PAKISTAN_CITIES.includes(form.city) && <option value={form.city}>{form.city}</option>}{PAKISTAN_CITIES.map((city) => <option key={city} value={city}>{city}</option>)}</select></label>
            <label className="checkout-address" htmlFor="checkout-address">Complete delivery address<textarea id="checkout-address" name="address" value={form.address} onChange={changeField} autoComplete="street-address" rows="5" placeholder="House, street, area and any useful delivery details" required /></label>
          </div>
          <div className="checkout-privacy"><i className="fa-solid fa-shield-heart" />Your details are saved securely to make your next checkout faster.</div>
          {message && <p className="checkout-form-message" role="status">{message}</p>}
          <button className="checkout-submit" type="submit" disabled={submitting}>{submitting ? "Placing your order..." : "Place cash on delivery order"}<i className="fa-solid fa-arrow-right" /></button>
        </form>
        <aside className="checkout-summary-card">
          <p className="checkout-eyebrow">Order summary</p><h2>{count} {count === 1 ? "item" : "items"} in your bag</h2>
          <div className="checkout-items">{items.map((item) => <article key={item.id}><img src={item.image || catalogPlaceholderImage} onError={handleCatalogImageError} alt="" /><div><h3>{item.name}</h3><p>{[item.color, item.size].filter(Boolean).join(" / ") || "Ready to ship"} · Qty {item.quantity}</p></div><strong>{money(Number(item.price || 0) * Number(item.quantity || 0))}</strong></article>)}</div>
          <div className="checkout-totals"><p><span>Subtotal</span><strong>{money(total)}</strong></p><p><span>Delivery</span><strong className="checkout-free">Free</strong></p><p className="checkout-grand-total"><span>Total</span><strong>{money(total)}</strong></p></div>
          <p className="checkout-cod-note"><i className="fa-solid fa-money-bill-wave" />Pay with cash when your order arrives.</p>
        </aside>
      </div>}
    </main></>
  );
}
