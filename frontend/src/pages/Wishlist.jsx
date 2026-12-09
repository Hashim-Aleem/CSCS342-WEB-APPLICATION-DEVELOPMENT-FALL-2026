import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AccountLayout from "../components/AccountLayout";
import { useCart } from "../context/CartContext";
import { deleteWishlistItem, fetchWishlist } from "../services/catalogApi";
import { catalogPlaceholderImage, handleCatalogImageError, money } from "../utils/store";

export default function Wishlist() {
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadWishlist() {
    try {
      setItems(await fetchWishlist());
    } catch (problem) {
      setError(problem.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadWishlist(); }, []);

  async function removeWishlistItem(id) {
    try {
      await deleteWishlistItem(id);
      await loadWishlist();
    } catch (problem) {
      setError(problem.message);
    }
  }

  async function moveToCart(item) {
    // Clothes with sizes: open the product page so the customer can choose one.
    if (item.product.sizes.length > 0) {
      navigate(`/products/${item.product.id}`);
      return;
    }
    try {
      await addToCart(item.product.id, "", 1);
    } catch (problem) {
      setError(problem.message);
      return;
    }
    await removeWishlistItem(item.id);
  }

  return (
    <AccountLayout active="wishlist">
      <section className="account-panel">
        <div className="panel-header">
          <div>
            <p className="dashboard-eyebrow">Saved</p>
            <h2>Wishlist Items</h2>
          </div>
          <span>{items.length} saved</span>
        </div>
        {error && <p className="catalog-notice" role="alert">{error}</p>}
        {loading ? <p className="loading">Loading...</p> : items.length === 0 ? (
          <div className="account-empty">
            <i className="fa-solid fa-heart" />
            <h3>Your wishlist is empty</h3>
            <p>Save products you love and come back to them later.</p>
            <Link to="/collections">Browse Collection</Link>
          </div>
        ) : (
          <div className="wishlist-grid">
            {items.map((item) => (
              <article className="wishlist-card" key={item.id}>
                <div className="wishlist-image-wrap"><img src={item.product.image || catalogPlaceholderImage} onError={handleCatalogImageError} alt={item.product.name} loading="lazy" /><button className="wishlist-remove" onClick={() => removeWishlistItem(item.id)} aria-label={`Remove ${item.product.name} from wishlist`}><i className="fa-solid fa-heart" aria-hidden="true" /></button></div>
                <div>
                  {item.product.category && <span className="wishlist-category">{item.product.category}</span>}
                  <h3>{item.product.name}</h3>
                  <p>{money(item.product.price)}</p>
                  <div className="wishlist-actions">
                    <button onClick={() => moveToCart(item)}>{item.product.sizes.length > 0 ? "Choose size" : "Add to cart"}</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </AccountLayout>
  );
}
