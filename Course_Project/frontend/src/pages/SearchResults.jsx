import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { fetchCategories, fetchProductPage } from "../services/catalogApi";
import { catalogPlaceholderImage, getCategoryLabel, handleCatalogImageError, money } from "../utils/store";

const PRODUCT_PAGE_SIZE = 48;

export default function SearchResults() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryFromUrl = new URLSearchParams(location.search).get("q")?.trim() || "";
  const [query, setQuery] = useState(queryFromUrl);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState("All");
  const [sortBy, setSortBy] = useState("catalog");

  useEffect(() => {
    setQuery(queryFromUrl);
  }, [queryFromUrl]);

  useEffect(() => {
    fetchCategories().then((list) => setCategories(list.map((item) => item.name))).catch(console.error);
  }, []);

  function loadPage(offset) {
    return fetchProductPage({ offset, limit: PRODUCT_PAGE_SIZE, category, search: queryFromUrl, sort: sortBy === "catalog" ? "" : sortBy });
  }

  useEffect(() => {
    let active = true;
    async function loadResults() {
      if (!queryFromUrl) {
        setProducts([]);
        setTotal(0);
        setHasMore(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const page = await loadPage(0);
        if (!active) return;
        setProducts(page.products);
        setTotal(page.total);
        setHasMore(page.hasMore);
      } catch (problem) {
        if (active) {
          setProducts([]);
          setTotal(0);
          setHasMore(false);
          setError(problem.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadResults();
    return () => { active = false; };
  }, [queryFromUrl, category, sortBy]);

  function submitSearch(event) {
    event.preventDefault();
    const nextQuery = query.trim();
    if (!nextQuery) return;
    navigate(`/search?q=${encodeURIComponent(nextQuery)}`);
  }

  async function loadMoreResults() {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const page = await loadPage(products.length);
      setProducts((items) => [...items, ...page.products].filter((product, index, all) => all.findIndex((item) => item.id === product.id) === index));
      setHasMore(page.hasMore);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar solid />
      <main className="search-results-page">
        <header className="search-results-head">
          <p className="collection-eyebrow">Andaaz catalog</p>
          <h1>Search the collection</h1>
          <form className="search-results-form" onSubmit={submitSearch}>
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by product, colour, or style" aria-label="Search products" autoComplete="off" />
            <button type="submit" aria-label="Submit search"><i className="fa-solid fa-arrow-right" /></button>
          </form>
          {!queryFromUrl && <div className="search-results-suggestions" aria-label="Popular searches">{["Kurtas", "Formal shirts", "Trousers", "Shoes"].map((suggestion) => <button key={suggestion} type="button" onClick={() => { setQuery(suggestion); navigate(`/search?q=${encodeURIComponent(suggestion)}`); }}>{suggestion}</button>)}</div>}
        </header>

        <div className="search-results-toolbar">
          <p aria-live="polite">{queryFromUrl ? <><strong>{total.toLocaleString()}</strong> {total === 1 ? "result" : "results"} for <strong>“{queryFromUrl}”</strong></> : "Explore the latest Andaaz pieces"}</p>
          <div className="search-results-controls">
            <label>
              <span>Category</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                {["All", ...categories].map((item) => <option key={item} value={item}>{getCategoryLabel(item)}</option>)}
              </select>
            </label>
            <label>
              <span>Sort</span>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                <option value="catalog">Relevance</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name</option>
              </select>
            </label>
          </div>
        </div>

        {error && <p className="catalog-notice" role="alert">{error}</p>}
        {loading && products.length === 0 ? (
          <div className="search-results-empty"><i className="fa-solid fa-spinner fa-spin" /><p>Searching the catalog...</p></div>
        ) : products.length > 0 ? (
          <div className="search-results-grid">
            {products.map((product) => (
              <article className="search-product-card" key={product.id}>
                <Link to={`/products/${product.id}`} className="search-product-image">
                  <img src={product.image || catalogPlaceholderImage} alt={product.name} onError={handleCatalogImageError} />
                </Link>
                <div className="search-product-content">
                  <p className="search-product-meta">{getCategoryLabel(product.category || "Other")}{product.gender && <span>{product.gender}</span>}</p>
                  <Link to={`/products/${product.id}`}><h2>{product.name}</h2></Link>
                  {product.color && <span className="search-product-colour">{product.color}</span>}
                  <strong>{money(product.price)}</strong>
                </div>
              </article>
            ))}
          </div>
        ) : queryFromUrl && !error ? (
          <div className="search-results-empty"><i className="fa-solid fa-magnifying-glass" /><h2>No matching products found</h2><p>Try a simpler product, colour, or category search.</p></div>
        ) : (
          <div className="search-results-empty"><i className="fa-solid fa-shirt" /><h2>Find your next piece</h2><p>Search by product type, colour, or style.</p></div>
        )}

        {hasMore && <button className="load-more-products" type="button" onClick={loadMoreResults} disabled={loading}>{loading ? "Loading..." : "Load More"}</button>}
      </main>
    </>
  );
}
