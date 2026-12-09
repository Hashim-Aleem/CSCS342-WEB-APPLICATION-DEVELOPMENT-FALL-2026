import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Toast from "../components/Toast";
import { useAuthUser } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { addWishlistItem, fetchCategories, fetchProductPage } from "../services/catalogApi";
import { getProductGender, matchesCollectionGender } from "../utils/productGender";
import { catalogPlaceholderImage, getCategoryLabel, handleCatalogImageError, money, sortSizes } from "../utils/store";

const PRODUCT_PAGE_SIZE = 48;

// Unisex products appear under both men and women.
function matchesCollectionAudience(product, audience) {
  return audience === "all" || matchesCollectionGender(product, audience);
}

export default function Collections() {
  const { user } = useAuthUser();
  const { addToCart: addCart } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const productListRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [showcasePool, setShowcasePool] = useState([]);
  const [categoryNames, setCategoryNames] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [hasMoreProducts, setHasMoreProducts] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const genderParam = new URLSearchParams(location.search).get("gender");
  const selectedGender = genderParam === "men" || genderParam === "women" ? genderParam : "all";
  const [sizeFilter, setSizeFilter] = useState("All");
  const [colorFilter, setColorFilter] = useState("All");
  const [priceFilter, setPriceFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [toast, setToast] = useState(null);

  function showToast(message, type = "success", actionLabel = "View Cart", actionTo = "/cart") {
    setToast({ message, type, actionLabel, actionTo });
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => setToast(null), 3000);
  }

  const catalogCategoryFilter = typeFilter !== "All" ? typeFilter : activeCategory !== "All" ? activeCategory : "All";
  const catalogGenderFilter = selectedGender === "all" ? "All" : selectedGender;

  // These sorts are done by Django, so they are correct across every page of products.
  const serverSort = ["price-low", "price-high", "name"].includes(sortBy) ? sortBy : "";

  function loadPage(offset) {
    return fetchProductPage({
      offset,
      limit: PRODUCT_PAGE_SIZE,
      category: catalogCategoryFilter,
      gender: catalogGenderFilter,
      search: catalogSearch,
      stock: "in",
      sort: serverSort
    });
  }

  // Load the category names, and some products for the pictures at the top.
  useEffect(() => {
    fetchCategories().then((list) => setCategoryNames(list.map((item) => item.name))).catch(console.error);
    fetchProductPage({ stock: "in", limit: 100 }).then((page) => setShowcasePool(page.products)).catch(console.error);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadFirstPage() {
      setLoadingProducts(true);
      setProducts([]);
      setHasMoreProducts(false);
      setLoadError("");
      try {
        const page = await loadPage(0);
        if (!active) return;
        setProducts(page.products);
        setHasMoreProducts(page.hasMore);
      } catch (error) {
        if (active) setLoadError(error.message);
      } finally {
        if (active) setLoadingProducts(false);
      }
    }
    loadFirstPage();
    return () => { active = false; };
  }, [catalogCategoryFilter, catalogGenderFilter, catalogSearch, serverSort]);

  async function loadMoreProducts() {
    if (loadingProducts) return;
    setLoadingProducts(true);
    try {
      const page = await loadPage(products.length);
      setProducts((items) => {
        const merged = [...items, ...page.products];
        return merged.filter((product, index, all) => all.findIndex((item) => item.id === product.id) === index);
      });
      setHasMoreProducts(page.hasMore);
    } catch (error) {
      console.error(error);
      showToast("Could not load more products right now.", "error");
    } finally {
      setLoadingProducts(false);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const type = params.get("type");
    const search = params.get("search")?.trim() || "";
    setTypeFilter(type || "All");
    setActiveCategory(type || "All");
    setCatalogSearch(search);
  }, [location.search]);
  const categories = ["All", ...categoryNames];
  const sizeOptions = useMemo(() => sortSizes(new Set(products.flatMap((product) => product.sizes || []))), [products]);
  const colorOptions = useMemo(() => [...new Set(products.flatMap((product) => product.color ? [product.color] : []))].sort(), [products]);
  const typeOptions = categories.filter((category) => category !== "All");
  const showcaseCategories = selectedGender === "women"
    ? [
      ["Tops", "Tops & Shirts"],
      ["Dresses", "Dresses"],
      ["Pants", "Trousers"],
      ["Hoodies", "Layers"]
    ] : selectedGender === "men"
    ? [
      ["Tops", "Casual Shirts"],
      ["Pants", "Trousers"],
      ["Hoodies", "Layers"],
      ["Accessories", "Accessories"]
    ] : [
      ["Tops", "Shirts"],
      ["Dresses", "Dresses"],
      ["Pants", "Trousers"],
      ["Accessories", "Accessories"]
    ];
  const showcaseProducts = useMemo(() => showcaseCategories.map(([category, label]) => {
    const matchingProducts = showcasePool.filter((product) => (
      matchesCollectionAudience(product, selectedGender)
      && product.category === category
      && product.image
    ));
    const product = matchingProducts.find((item) => item.featured)
      || matchingProducts[0];
    return product ? { ...product, showcaseCategory: category, showcaseLabel: label } : null;
  }).filter(Boolean), [selectedGender, showcasePool]);
  const activeFilterCount = [priceFilter, colorFilter, sizeFilter, typeFilter].filter((value) => value !== "All").length;
  const sortOptions = [
    ["featured", "Featured"],
    ["category", "Category Order"],
    ["price-low", "Price: Low to High"],
    ["price-high", "Price: High to Low"],
    ["name", "Name"]
  ];
  const activeSortLabel = sortOptions.find(([value]) => value === sortBy)?.[1] || "Featured";

  const filteredProducts = useMemo(() => {
    const result = products.filter((product) => {
      const sizeMatch = sizeFilter === "All" || product.sizes?.includes(sizeFilter);
      const productColors = product.color ? [product.color] : [];
      const colorMatch = colorFilter === "All" || productColors.includes(colorFilter);
      const price = Number(product.price || 0);
      const priceMatch = priceFilter === "All"
        || (priceFilter === "under-3000" && price < 3000)
        || (priceFilter === "3000-6000" && price >= 3000 && price <= 6000)
        || (priceFilter === "6000-10000" && price > 6000 && price <= 10000)
        || (priceFilter === "over-10000" && price > 10000);
      return sizeMatch && colorMatch && priceMatch;
    });

    if (sortBy === "featured") return [...result].sort((a, b) => Number(b.featured) - Number(a.featured));
    if (sortBy === "category") return [...result].sort((a, b) => a.category.localeCompare(b.category));
    return result;
  }, [products, sizeFilter, colorFilter, priceFilter, sortBy]);
  const visibleProducts = filteredProducts;

  async function addToCart(product) {
    if (!user) {
      showToast("Please login before adding products to cart.", "error");
      navigate("/login");
      return;
    }
    // Clothes with sizes: open the product page so the customer can choose one.
    if (product.sizes.length > 0) {
      navigate(`/products/${product.id}`);
      return;
    }
    try {
      await addCart(product.id, "", 1);
      showToast(`${product.name} added to cart.`);
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  async function addToWishlist(product) {
    if (!user) {
      showToast("Please login before saving products.", "error");
      navigate("/login");
      return;
    }
    try {
      await addWishlistItem(product.id);
      showToast(`${product.name} added to wishlist.`, "success", "View Wishlist", "/profile/wishlist");
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  function openShowcaseCategory(category) {
    setActiveCategory(category);
    setTypeFilter(category);
    window.setTimeout(() => productListRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  function selectCollectionGender(gender) {
    if (gender === selectedGender) return;
    setActiveCategory("All");
    setTypeFilter("All");
    const params = new URLSearchParams(location.search);
    params.set("gender", gender);
    params.delete("type");
    navigate({ pathname: "/collections", search: `?${params.toString()}` });
    window.setTimeout(() => {
      productListRef.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start"
      });
    }, 0);
  }

  return (
    <>
      <Navbar solid />
      <section className="collections-section">
        <div className="collection-showcase">
          <div className="collection-showcase-heading">
            <p className="collection-eyebrow">Andaaz</p>
            <h1 className="collection-title">Featured Collections</h1>
            <div className="collection-audience-tabs" aria-label="Featured collection department">
              {[['all', 'All'], ['men', 'Men'], ['women', 'Women']].map(([department, label]) => (
                <button
                  className={selectedGender === department ? "active" : ""}
                  key={department}
                  onClick={() => selectCollectionGender(department)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="collection-showcase-grid">
            {showcaseProducts.map((product, index) => (
              <button
                className={`collection-showcase-card ${index === 0 ? "spotlight" : ""}`}
                key={`${selectedGender}-${product.showcaseCategory}`}
                onClick={() => openShowcaseCategory(product.showcaseCategory)}
                type="button"
              >
                <img src={product.image || catalogPlaceholderImage} onError={handleCatalogImageError} alt={`${product.showcaseLabel} collection`} />
                <span>{product.showcaseLabel}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="collection-catalog" ref={productListRef}>
          <div className="collection-catalog-heading">
            <p className="collection-eyebrow">Shop the edit</p>
            <h2>{catalogSearch ? `Results for \"${catalogSearch}\"` : "All Pieces"} <span aria-live="polite">&middot; {filteredProducts.length} {filteredProducts.length === 1 ? "item" : "items"}</span></h2>
          </div>
        </div>
        <div className="collection-tabs" aria-label="Product categories">
          {categories.map((category) => (
            <button
              className={`collection-tab ${activeCategory === category ? "active" : ""}`}
              key={category}
              onClick={() => {
                setActiveCategory(category);
                setTypeFilter(category);
              }}
              type="button"
            >
              {getCategoryLabel(category)}
            </button>
          ))}
        </div>
        <div className="collection-toolbar">
          <button className="filter-open-btn" type="button" onClick={() => setFilterOpen(true)}>
            <i className="fa-solid fa-sliders" />
            Filter
            {activeFilterCount > 0 && <span>{activeFilterCount}</span>}
          </button>
          <div className={`sort-control sort-menu ${sortOpen ? "open" : ""}`}>
            <span>Sort</span>
            <button type="button" className="sort-menu-trigger" onClick={() => setSortOpen((open) => !open)} aria-expanded={sortOpen}>
              {activeSortLabel}
              <i className="fa-solid fa-chevron-down" />
            </button>
            {sortOpen && (
              <div className="sort-menu-list" role="menu">
                {sortOptions.map(([value, label]) => (
                  <button
                    type="button"
                    className={sortBy === value ? "active" : ""}
                    key={value}
                    onClick={() => {
                      setSortBy(value);
                      setSortOpen(false);
                    }}
                    role="menuitem"
                  >
                    <span>{label}</span>
                    {sortBy === value && <i className="fa-solid fa-check" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className={`filter-drawer-backdrop ${filterOpen ? "open" : ""}`} onClick={() => setFilterOpen(false)} />
        <aside className={`filter-drawer ${filterOpen ? "open" : ""}`} aria-hidden={!filterOpen} inert={!filterOpen}>
          <button className="filter-close" type="button" onClick={() => setFilterOpen(false)} aria-label="Close filters">
            <i className="fa-solid fa-xmark" />
          </button>
          <details className="filter-section" open>
            <summary>Department</summary>
            <div className="filter-options">
              {[
                ["all", "All"],
                ["women", "Women"],
                ["men", "Men"]
              ].map(([value, label]) => (
                <button className={selectedGender === value ? "active" : ""} key={value} type="button" onClick={() => selectCollectionGender(value)}>{label}</button>
              ))}
            </div>
          </details>
          <details className="filter-section" open>
            <summary>Price</summary>
            <div className="filter-options">
              {[
                ["All", "All prices"],
                ["under-3000", "Under PKR 3,000"],
                ["3000-6000", "PKR 3,000 - 6,000"],
                ["6000-10000", "PKR 6,000 - 10,000"],
                ["over-10000", "Over PKR 10,000"]
              ].map(([value, label]) => (
                <button className={priceFilter === value ? "active" : ""} key={value} type="button" onClick={() => setPriceFilter(value)}>{label}</button>
              ))}
            </div>
          </details>
          <details className="filter-section">
            <summary>Color</summary>
            <div className="filter-options filter-scroll">
              <button className={colorFilter === "All" ? "active" : ""} type="button" onClick={() => setColorFilter("All")}>All colors</button>
              {colorOptions.map((color) => (
                <button className={colorFilter === color ? "active" : ""} key={color} type="button" onClick={() => setColorFilter(color)}>{color}</button>
              ))}
            </div>
          </details>
          <details className="filter-section">
            <summary>Size</summary>
            <div className="filter-options size-filter-options">
              <button className={sizeFilter === "All" ? "active" : ""} type="button" onClick={() => setSizeFilter("All")}>All</button>
              {sizeOptions.map((size) => (
                <button className={sizeFilter === size ? "active" : ""} key={size} type="button" onClick={() => setSizeFilter(size)}>{size}</button>
              ))}
            </div>
          </details>
          <details className="filter-section">
            <summary>Type</summary>
            <div className="filter-options">
              <button className={typeFilter === "All" ? "active" : ""} type="button" onClick={() => { setTypeFilter("All"); setActiveCategory("All"); }}>All types</button>
              {typeOptions.map((type) => (
                <button className={typeFilter === type ? "active" : ""} key={type} type="button" onClick={() => { setTypeFilter(type); setActiveCategory(type); }}>{getCategoryLabel(type)}</button>
              ))}
            </div>
          </details>
          <div className="filter-drawer-actions">
            <button type="button" onClick={() => {
              setPriceFilter("All");
              setColorFilter("All");
              setSizeFilter("All");
              setTypeFilter("All");
              setActiveCategory("All");
            }}>Clear All</button>
            <button type="button" onClick={() => setFilterOpen(false)}>Show Products</button>
          </div>
        </aside>
        {loadError && <p className="catalog-notice" role="alert">{loadError}</p>}
        <div className="collection-grid">
          {loadingProducts && products.length === 0 ? (
            <div className="account-empty collection-empty">
              <i className="fa-solid fa-spinner" />
              <h3>Loading products</h3>
              <p>Fetching the product catalog.</p>
            </div>
          ) : visibleProducts.map((product) => (
            <div className="product-card" key={product.id}>
              <div className="image-box">
                <Link to={`/products/${product.id}`}>
                  <img className="product-image" src={product.image || catalogPlaceholderImage} onError={handleCatalogImageError} alt={product.name} loading="lazy" />
                </Link>
                <button className="wishlist-btn" onClick={() => addToWishlist(product)} aria-label={`Add ${product.name} to wishlist`}>
                  <i className="fa-regular fa-heart" />
                </button>
                <button className="cart-btn" onClick={() => addToCart(product)} aria-label={`Add ${product.name} to cart`}>
                  <i className="fa-solid fa-cart-shopping" />
                </button>
              </div>
              <div className="card-content">
                <Link to={`/products/${product.id}`}><h1>{product.name}</h1></Link>
                {getProductGender(product) !== "unisex" && getProductGender(product) !== "other" && <p className="product-gender">{getProductGender(product) === "men" ? "Men" : "Women"}</p>}
                {product.color && <p className="product-color">{product.color}</p>}
                <p className="price">{money(product.price)}</p>
                {product.sizes?.length > 0 && (
                  <div className="product-sizes" aria-label={`Available sizes for ${product.name}`}>
                    {product.sizes.slice(0, 8).map((size) => <span key={size}>{size}</span>)}
                    {product.sizes.length > 8 && <span>+{product.sizes.length - 8}</span>}
                  </div>
                )}
              </div>
            </div>
          ))}
          {!loadingProducts && !loadError && filteredProducts.length === 0 && (
            <p className="empty">
              No products match these filters.
              {activeCategory !== "All" && <button type="button" onClick={() => { setActiveCategory("All"); setTypeFilter("All"); }}>Show all products</button>}
            </p>
          )}
        </div>
        {hasMoreProducts && (
          <button className="load-more-products" type="button" onClick={loadMoreProducts} disabled={loadingProducts}>
            {loadingProducts ? "Loading..." : "Load More"}
          </button>
        )}
      </section>
      {toast && <Toast message={toast.message} type={toast.type} actionLabel={toast.actionLabel} actionTo={toast.actionTo} onClose={() => setToast(null)} />}
    </>
  );
}
