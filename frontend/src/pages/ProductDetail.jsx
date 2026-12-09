import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCartToast } from "../components/CartToastContext";
import { flyToCart } from "../components/flyToCart";
import Navbar from "../components/Navbar";
import ProductReviews from "../components/ProductReviews";
import Toast from "../components/Toast";
import { useAuthUser } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { addWishlistItem, fetchProduct, fetchSimilarProducts, fetchWishlist, recordProductView } from "../services/catalogApi";
import { catalogPlaceholderImage, handleCatalogImageError, money, sortSizes } from "../utils/store";

function ProductDetailSkeleton() {
  return <main className="product-detail-page product-detail-skeleton" aria-busy="true" aria-label="Loading product">
    <div className="skeleton-line skeleton-back" />
    <div className="product-detail-layout">
      <div className="skeleton-image" />
      <div className="skeleton-details"><span /><h1 /><p /><p /><div /><div /></div>
    </div>
  </main>;
}

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuthUser();
  const { addToCart: addCart } = useCart();
  const { showCartToast } = useCartToast();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [toast, setToast] = useState(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistSaving, setWishlistSaving] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const galleryCloseRef = useRef(null);
  const galleryTouchStart = useRef(0);
  const addFeedbackTimerRef = useRef(null);

  const images = product ? [product.image || catalogPlaceholderImage] : [];
  const availableSizes = product ? sortSizes(product.sizes) : [];
  const availableStock = product ? product.stock : 0;
  const details = [
    ["Brand", product?.brand],
    ["Delivery", product ? "Cash on delivery across Pakistan." : ""]
  ].filter(([, content]) => Boolean(content));

  function showToast(message, type = "success", actionLabel = "View Cart", actionTo = "/cart") {
    setToast({ message, type, actionLabel, actionTo });
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => () => window.clearTimeout(addFeedbackTimerRef.current), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setProduct(null);
    setLoadError("");
    setSelectedSize("");
    setSelectedImage(0);
    setQuantity(1);
    setGalleryOpen(false);
    async function loadProduct() {
      try {
        const loaded = await fetchProduct(id);
        if (active) setProduct(loaded);
      } catch (error) {
        if (active && error.status !== 404) setLoadError(error.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProduct();
    return () => { active = false; };
  }, [id, retryCount]);

  useEffect(() => {
    let active = true;
    if (!user?.id || !product?.id) {
      setWishlisted(false);
      return undefined;
    }
    fetchWishlist()
      .then((items) => { if (active) setWishlisted(items.some((item) => item.product.id === product.id)); })
      .catch(() => { if (active) setWishlisted(false); });
    return () => { active = false; };
  }, [product?.id, user?.id]);

  useEffect(() => {
    let active = true;
    if (!product?.id) {
      setRelatedProducts([]);
      return undefined;
    }
    setRelatedLoading(true);
    // Django's AI engine finds the products most like this one.
    fetchSimilarProducts(product.id)
      .then((items) => { if (active) setRelatedProducts(items); })
      .catch(() => { if (active) setRelatedProducts([]); })
      .finally(() => { if (active) setRelatedLoading(false); });
    return () => { active = false; };
  }, [product?.id]);

  // Tell the AI engine that this customer looked at this product.
  useEffect(() => {
    if (user?.id && product?.id) recordProductView(product.id).catch(console.error);
  }, [product?.id, user?.id]);

  useEffect(() => {
    if (!galleryOpen) return undefined;
    galleryCloseRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") setGalleryOpen(false);
      if (images.length > 1 && event.key === "ArrowRight") setSelectedImage((index) => (index + 1) % images.length);
      if (images.length > 1 && event.key === "ArrowLeft") setSelectedImage((index) => (index - 1 + images.length) % images.length);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [galleryOpen, images.length]);

  function selectSize(size) {
    setSelectedSize(size);
    setQuantity(1);
  }

  async function addToCart(triggerElement = null) {
    if (adding || !product) return false;
    if (!user) {
      showToast("Please login before adding products to cart.", "error");
      navigate("/login", { state: { from: `/products/${id}` } });
      return false;
    }
    if (availableSizes.length && !selectedSize) {
      showToast("Please choose a size first.", "error");
      return false;
    }
    if (quantity > availableStock || availableStock <= 0) {
      showToast("The requested quantity is not available.", "error");
      return false;
    }
    setAdding(true);
    try {
      await addCart(product.id, selectedSize, quantity);
      showCartToast({
        image: images[selectedImage] || product.image,
        name: product.name,
        size: selectedSize,
        quantity,
        price: product.price
      });
      if (triggerElement) {
        setAddedFeedback(true);
        window.clearTimeout(addFeedbackTimerRef.current);
        addFeedbackTimerRef.current = window.setTimeout(() => setAddedFeedback(false), 2000);
        flyToCart(triggerElement, document.querySelector("[data-cart-icon]"));
      }
      return true;
    } catch (error) {
      showToast(error.message, "error");
      return false;
    } finally {
      setAdding(false);
    }
  }

  async function buyNow() {
    const added = await addToCart();
    if (added) navigate("/cart");
  }

  async function addToWishlist() {
    if (!user) {
      showToast("Please login before saving products.", "error");
      navigate("/login", { state: { from: `/products/${id}` } });
      return;
    }
    if (wishlisted || wishlistSaving) return;
    setWishlistSaving(true);
    try {
      await addWishlistItem(product.id);
      setWishlisted(true);
      showToast(`${product.name} saved to wishlist.`, "success", "View Wishlist", "/profile/wishlist");
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setWishlistSaving(false);
    }
  }

  function moveImage(direction) {
    if (images.length < 2) return;
    setSelectedImage((index) => (index + direction + images.length) % images.length);
  }

  function handleGalleryTouchEnd(event) {
    const distance = event.changedTouches[0].clientX - galleryTouchStart.current;
    if (Math.abs(distance) > 40) moveImage(distance > 0 ? -1 : 1);
  }

  if (loading) return <><Navbar solid /><ProductDetailSkeleton /></>;
  if (!product) return <><Navbar solid /><section className="product-detail-page"><div className="account-empty"><i className="fa-solid fa-box-open" /><h3>{loadError ? "Product unavailable" : "Product not found"}</h3><p>{loadError || "This item is no longer available."}</p>{loadError && <button className="detail-retry" type="button" onClick={() => setRetryCount((count) => count + 1)}>Try again</button>}<Link to="/collections">Back to Collection</Link></div></section></>;

  return (
    <>
      <Navbar solid />
      <main className="product-detail-page">
        <nav className="detail-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><i className="fa-solid fa-chevron-right" aria-hidden="true" /><Link to="/collections">Collections</Link><i className="fa-solid fa-chevron-right" aria-hidden="true" /><span>{product.category || "Product"}</span>
        </nav>
        <section className="product-detail-layout">
          <section className="detail-gallery" aria-label="Product image gallery">
            <div className="detail-main-media" onTouchStart={(event) => { galleryTouchStart.current = event.touches[0].clientX; }} onTouchEnd={handleGalleryTouchEnd}>
              <button className="detail-image-open" type="button" onClick={() => setGalleryOpen(true)} aria-label={`Expand image ${selectedImage + 1} of ${images.length}`}>
                <img className="detail-main-image" src={images[selectedImage] || catalogPlaceholderImage} onError={handleCatalogImageError} alt={product.name} fetchPriority="high" />
                <span><i className="fa-solid fa-expand" /> View image</span>
              </button>
              {images.length > 1 && <>
                <button className="gallery-nav gallery-nav--previous" type="button" onClick={() => moveImage(-1)} aria-label="Previous product image"><i className="fa-solid fa-chevron-left" /></button>
                <button className="gallery-nav gallery-nav--next" type="button" onClick={() => moveImage(1)} aria-label="Next product image"><i className="fa-solid fa-chevron-right" /></button>
              </>}
            </div>
            {images.length > 1 && <div className="detail-thumbnails" aria-label="Product images">
              {images.map((image, index) => <button type="button" key={image} className={selectedImage === index ? "active" : ""} onClick={() => setSelectedImage(index)} aria-label={`View image ${index + 1}`} aria-pressed={selectedImage === index}><img src={image} onError={handleCatalogImageError} alt="" loading="lazy" /></button>)}
            </div>}
          </section>

          <section className="detail-info">
            <p className="detail-category">{product.category || "Andaaz Collection"}</p>
            <h1>{product.name}</h1>
            {product.color && <p className="detail-color">{product.color}</p>}
            <p className="detail-price">{money(product.price)}</p>
            {product.description && <p className="detail-description">{product.description}</p>}

            {availableSizes.length > 0 && <section className="detail-option-group detail-size-section">
              <div className="detail-option-label"><span>Size</span></div>
              <div className="detail-size-options" aria-label="Choose size">
                {availableSizes.map((size) => <button className={selectedSize === size ? "active" : ""} key={size} type="button" aria-pressed={selectedSize === size} onClick={() => selectSize(size)}>{size}</button>)}
              </div>
            </section>}

            <div className="detail-stock">
              <span className={`stock-pill ${availableStock <= 5 ? "low" : ""}`}>{availableStock > 0 ? `${availableStock} available` : "Out of stock"}</span>
            </div>

            <div className="detail-quantity">
              <span>Quantity</span>
              <div className="quantity" aria-label="Quantity">
                <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity" disabled={quantity <= 1}>-</button>
                <span>{quantity}</span>
                <button type="button" onClick={() => setQuantity((value) => Math.min(Math.max(1, availableStock), value + 1))} aria-label="Increase quantity" disabled={quantity >= availableStock || availableStock <= 0}>+</button>
              </div>
            </div>

            <div className="detail-actions">
              <button className={`detail-add-button${addedFeedback ? " added" : ""}`} type="button" onClick={(event) => addToCart(event.currentTarget)} disabled={adding || addedFeedback || availableStock <= 0}><i className={addedFeedback ? "fa-solid fa-check" : "fa-solid fa-cart-shopping"} /> <span className="detail-add-button__label">{adding ? "Adding..." : addedFeedback ? "Added to bag" : "Add to Cart"}</span></button>
              <button className="detail-buy-button" type="button" onClick={buyNow} disabled={adding || availableStock <= 0}>Buy Now</button>
              <button className={`detail-wishlist-button ${wishlisted ? "saved" : ""}`} type="button" onClick={addToWishlist} disabled={wishlistSaving || wishlisted} aria-pressed={wishlisted}><i className={wishlisted ? "fa-solid fa-heart" : "fa-regular fa-heart"} /> {wishlisted ? "Saved" : "Wishlist"}</button>
            </div>

            <div className="detail-assurance" aria-label="Shopping information">
              <span><i className="fa-solid fa-lock" /> Secure checkout</span>
              <span><i className="fa-solid fa-money-bill-wave" /> Cash on delivery</span>
              <span><i className="fa-solid fa-box" /> Stock checked at checkout</span>
            </div>

            {details.length > 0 && <section className="detail-accordions" aria-label="Product details">
              {details.map(([title, content], index) => <details key={title} open={index === 0}><summary>{title}<i className="fa-solid fa-chevron-down" /></summary><p>{content}</p></details>)}
            </section>}
          </section>
        </section>

        <ProductReviews key={product.id} productId={product.id} />

        <section className="related-products" aria-labelledby="related-products-title">
          <div className="related-products__head"><div><p>More from Andaaz</p><h2 id="related-products-title">You May Also Like</h2></div><Link to={`/collections?type=${encodeURIComponent(product.category)}`}>View collection <i className="fa-solid fa-arrow-right" /></Link></div>
          {relatedLoading ? <div className="related-products__grid related-products__skeletons">{Array.from({ length: 4 }, (_, index) => <div className="related-product-skeleton" key={index} />)}</div> : relatedProducts.length > 0 && <div className="related-products__grid">
            {relatedProducts.map((item) => <Link className="related-product-card" key={item.id} to={`/products/${item.id}`}><img src={item.image || catalogPlaceholderImage} onError={handleCatalogImageError} alt={item.name} loading="lazy" /><div><p>{item.category || "Andaaz"}</p><h3>{item.name}</h3><strong>{money(item.price)}</strong></div></Link>)}
          </div>}
        </section>
      </main>

      {galleryOpen && <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label="Expanded product image" onClick={() => setGalleryOpen(false)}>
        <button className="gallery-lightbox__close" ref={galleryCloseRef} type="button" onClick={() => setGalleryOpen(false)} aria-label="Close image viewer"><i className="fa-solid fa-xmark" /></button>
        <div className="gallery-lightbox__content" onClick={(event) => event.stopPropagation()}>
          <img src={images[selectedImage] || catalogPlaceholderImage} onError={handleCatalogImageError} alt={product.name} />
          {images.length > 1 && <><button className="gallery-nav gallery-nav--previous" type="button" onClick={() => moveImage(-1)} aria-label="Previous product image"><i className="fa-solid fa-chevron-left" /></button><button className="gallery-nav gallery-nav--next" type="button" onClick={() => moveImage(1)} aria-label="Next product image"><i className="fa-solid fa-chevron-right" /></button></>}
        </div>
      </div>}
      {toast && <Toast message={toast.message} type={toast.type} actionLabel={toast.actionLabel} actionTo={toast.actionTo} onClose={() => setToast(null)} />}
    </>
  );
}
