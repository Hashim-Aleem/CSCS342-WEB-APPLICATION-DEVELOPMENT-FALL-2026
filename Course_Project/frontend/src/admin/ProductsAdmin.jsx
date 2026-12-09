import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import { createProduct, deleteProduct, fetchCategories, fetchProductPage, fetchProductStats, updateProduct } from "../services/catalogApi";
import { catalogPlaceholderImage, handleCatalogImageError, money } from "../utils/store";

const EMPTY_FORM = { name: "", category: "", price: "", stock: "", sizes: "", gender: "unisex", description: "", is_featured: false, file: null };

function AdminInput({ label, value, onChange, type = "text" }) {
  return <div><label>{label}</label><input aria-label={label} type={type} value={value} min={type === "number" ? 0 : undefined} onChange={(event) => onChange(event.target.value)} /></div>;
}

export default function ProductsAdmin() {
  const pageSize = 20;
  const [products, setProducts] = useState([]);
  const [productTotal, setProductTotal] = useState(0);
  const [catalogStats, setCatalogStats] = useState({ total: 0, stock: 0, low_stock: 0, categories: 0 });
  const [categories, setCategories] = useState([]);
  const [formError, setFormError] = useState("");
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productError, setProductError] = useState("");
  const [adminPage, setAdminPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [stockFilter, setStockFilter] = useState("All");
  const [adminSort, setAdminSort] = useState("newest");
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);

  async function loadProductsPage() {
    setLoadingProducts(true);
    setProductError("");
    try {
      const [page, stats, categoryList] = await Promise.all([
        fetchProductPage({ offset: (adminPage - 1) * pageSize, limit: pageSize, category: categoryFilter, search: search.trim(), stock: stockFilter, sort: adminSort }),
        fetchProductStats(),
        fetchCategories()
      ]);
      setProducts(page.products);
      setProductTotal(page.total);
      setCatalogStats(stats);
      setCategories(categoryList);
    } catch (error) {
      setProductError(error.message);
    } finally {
      setLoadingProducts(false);
    }
  }

  useEffect(() => {
    loadProductsPage();
  }, [adminPage, categoryFilter, stockFilter, adminSort, search, reloadKey]);

  function refreshProducts() {
    setSelectedProductIds([]);
    setAdminPage(1);
    setReloadKey((value) => value + 1);
  }

  function updateProductView(setter, value) {
    setter(value);
    setSelectedProductIds([]);
    setAdminPage(1);
  }

  function resetForm() {
    setEditingId(null);
    setShowForm(false);
    setPreview("");
    setForm(EMPTY_FORM);
    setFormError("");
  }

  async function submit(event) {
    event.preventDefault();
    setFormError("");
    if (!form.name.trim() || !form.category || !form.description.trim()) return setFormError("Enter a name, category and description.");
    if (!(Number(form.price) >= 1)) return setFormError("Enter a price of at least 1.");
    if (form.stock === "" || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) return setFormError("Stock must be 0 or a higher whole number.");
    if (!form.file && !editingId) return setFormError("Please select a product image.");
    setSaving(true);
    try {
      if (editingId) await updateProduct(editingId, form);
      else await createProduct(form);
      resetForm();
      refreshProducts();
    } catch (error) {
      // Show the first problem Django found.
      const problems = Object.values(error.fields || {});
      setFormError(Array.isArray(problems[0]) ? problems[0][0] : error.message);
    } finally {
      setSaving(false);
    }
  }

  function openEditor(product) {
    const category = categories.find((item) => item.name === product.category);
    setEditingId(product.id);
    setFormError("");
    setPreview(product.image || "");
    setForm({ name: product.name, category: category ? category.id : "", price: product.price, stock: product.stock, sizes: product.sizes.join(","), gender: product.gender, description: product.description, is_featured: product.featured, file: null });
  }

  async function removeProduct(id) {
    if (!confirm("Delete this product?")) return;
    try {
      await deleteProduct(id);
    } catch (error) {
      setProductError(error.message);
      return;
    }
    if (editingId === id) resetForm();
    setSelectedProductIds((ids) => ids.filter((selectedId) => selectedId !== id));
    refreshProducts();
  }

  const visibleAdminProducts = products;
  const totalPages = Math.max(1, Math.ceil(productTotal / pageSize));
  const paginationPages = Array.from(new Set([
    1,
    ...Array.from({ length: 5 }, (_, index) => Math.min(Math.max(1, adminPage - 2 + index), totalPages)),
    totalPages
  ])).sort((left, right) => left - right);
  const visibleStart = productTotal === 0 ? 0 : ((adminPage - 1) * pageSize) + 1;
  const visibleEnd = Math.min((adminPage - 1) * pageSize + visibleAdminProducts.length, productTotal);
  const selectedProductSet = useMemo(() => new Set(selectedProductIds), [selectedProductIds]);
  const visibleProductIds = visibleAdminProducts.map((product) => product.id);
  const visibleSelectedCount = visibleProductIds.filter((id) => selectedProductSet.has(id)).length;
  const allVisibleSelected = visibleProductIds.length > 0 && visibleSelectedCount === visibleProductIds.length;

  function toggleProductSelection(id) {
    setSelectedProductIds((ids) => ids.includes(id) ? ids.filter((selectedId) => selectedId !== id) : [...ids, id]);
  }

  function toggleVisibleSelection() {
    setSelectedProductIds((ids) => {
      if (allVisibleSelected) return ids.filter((id) => !visibleProductIds.includes(id));
      return [...new Set([...ids, ...visibleProductIds])];
    });
  }

  async function deleteSelectedProducts() {
    if (selectedProductIds.length === 0) return;
    if (!confirm(`Delete ${selectedProductIds.length} selected product${selectedProductIds.length > 1 ? "s" : ""}?`)) return;
    try {
      // One at a time, because SQLite handles one change at once.
      for (const id of selectedProductIds) await deleteProduct(id);
    } catch (error) {
      setProductError(error.message);
      return;
    }
    setSelectedProductIds([]);
    refreshProducts();
  }

  const productForm = (
    <section className="product-form product-modal-card">
      <button className="product-modal-close" type="button" onClick={resetForm} aria-label="Close product form">
        <i className="fa-solid fa-xmark" />
      </button>
      <div className="panel-header">
        <div>
          <p className="dashboard-eyebrow">{editingId ? "Update Item" : "Create Item"}</p>
          <h2>{editingId ? "Edit Product" : "Add New Product"}</h2>
        </div>
      </div>

      <form onSubmit={submit} noValidate>
        {formError && <p className="catalog-notice" role="alert">{formError}</p>}
        <div className="form-grid">
          <AdminInput label="Product Name" value={form.name} onChange={(name) => setForm({ ...form, name })} />
          <div>
            <label>Category</label>
            <select aria-label="Category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
              <option value="">Select Category</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </div>
          <AdminInput label="Price (PKR)" type="number" value={form.price} onChange={(price) => setForm({ ...form, price })} />
          <AdminInput label="Stock" type="number" value={form.stock} onChange={(stock) => setForm({ ...form, stock })} />
          <AdminInput label="Sizes, separated by commas (optional)" value={form.sizes} onChange={(sizes) => setForm({ ...form, sizes })} />
          <div>
            <label>Department</label>
            <select aria-label="Department" value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })}>
              <option value="unisex">Unisex</option>
              <option value="men">Men</option>
              <option value="women">Women</option>
            </select>
          </div>
        </div>

        <label>Description</label>
        <textarea aria-label="Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows="5" placeholder="Write a short product description..." />

        <div className="image-upload-row">
          <div>
            <label>Product Image</label>
            <input type="file" aria-label="Product image" accept="image/*" onChange={(event) => {
              const file = event.target.files[0];
              setForm({ ...form, file });
              if (file) setPreview(URL.createObjectURL(file));
            }} />
          </div>
          {preview ? (
            <img id="previewImage" src={preview} alt="Preview" />
          ) : (
            <div className="preview-placeholder">
              <i className="fa-regular fa-image" />
              <span>Preview</span>
            </div>
          )}
        </div>

        <div className="button-group">
          <button id="saveBtn" disabled={saving}>
            {saving ? "Saving..." : editingId ? "Update Product" : "Save Product"}
          </button>
          {editingId && <button id="modalDeleteBtn" type="button" onClick={() => removeProduct(editingId)}>Delete Product</button>}
          <button id="cancelBtn" type="button" onClick={resetForm}>Cancel</button>
        </div>
      </form>
    </section>
  );

  return (
    <AdminLayout active="products">
      <section className="products-admin-page">
        <header className="product-studio-header">
          <div>
            <p className="product-studio-eyebrow">Catalog</p>
            <h1>Product Studio</h1>
            <p>Manage live inventory, review catalog quality, and keep your storefront product edits clean.</p>
          </div>
          <button className="product-studio-new" type="button" onClick={() => {
            resetForm();
            setShowForm(true);
          }}>
            <i className="fa-solid fa-plus" aria-hidden="true" />
            New product
          </button>
        </header>

        <section className="product-studio-stats" aria-label="Catalog metrics">
          <article><span>Total products</span><strong>{Number(catalogStats.total || 0).toLocaleString()}</strong></article>
          <article><span>Categories</span><strong>{catalogStats.categories}</strong></article>
          <article><span>Low stock</span><strong>{catalogStats.low_stock}</strong></article>
          <article><span>Stock units</span><strong>{Number(catalogStats.stock || 0).toLocaleString()}</strong></article>
        </section>

        <section className="product-studio-library">
          <div className="product-studio-library-head">
            <div>
              <p className="product-studio-eyebrow">Inventory control</p>
              <h2>Product Library</h2>
              <p>{loadingProducts ? "Loading products..." : <>Showing {visibleStart.toLocaleString()}-{visibleEnd.toLocaleString()} of {productTotal.toLocaleString()} products · {catalogStats.categories} categories · <button type="button" onClick={() => updateProductView(setStockFilter, "low")}>{catalogStats.low_stock} low stock</button></>}</p>
            </div>
            <label className="product-studio-search">
              <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
              <input value={search} onChange={(event) => updateProductView(setSearch, event.target.value)} placeholder="Search by name" aria-label="Search products by name" />
            </label>
          </div>

          <div className="product-studio-filters">
            <label><span>Category</span><select value={categoryFilter} onChange={(event) => updateProductView(setCategoryFilter, event.target.value)}><option value="All">All categories</option>{categories.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}</select></label>
            <label><span>Stock</span><select value={stockFilter} onChange={(event) => updateProductView(setStockFilter, event.target.value)}><option value="All">All stock</option><option value="in">In stock</option><option value="low">Low stock</option><option value="out">Out of stock</option></select></label>
            <label><span>Sort</span><select value={adminSort} onChange={(event) => updateProductView(setAdminSort, event.target.value)}><option value="newest">Newest first</option><option value="name">Name: A-Z</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="stock-low">Stock: low first</option><option value="stock-high">Stock: high first</option></select></label>
            <button className="product-studio-clear" type="button" onClick={() => { setSearch(""); setCategoryFilter("All"); setStockFilter("All"); setAdminSort("newest"); setSelectedProductIds([]); setAdminPage(1); }}>Clear</button>
          </div>

          {productError && <div className="product-studio-notice" role="status"><span>{productError}</span><button type="button" onClick={() => setReloadKey((value) => value + 1)}>Try again</button></div>}

          {selectedProductIds.length > 0 && (
            <div className="product-studio-bulk">
              <span><strong>{selectedProductIds.length}</strong> selected</span>
              <button type="button" onClick={() => setSelectedProductIds([])}>Clear selection</button>
              <button type="button" onClick={deleteSelectedProducts}><i className="fa-solid fa-trash" aria-hidden="true" />Delete selected</button>
            </div>
          )}

          <div className="product-studio-table-wrap">
            <table className="product-studio-table">
              <thead><tr><th className="product-studio-select"><input type="checkbox" checked={allVisibleSelected} onChange={toggleVisibleSelection} aria-label="Select all visible products" /></th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Tools</th></tr></thead>
              <tbody>
                {loadingProducts ? Array.from({ length: 8 }, (_, index) => <tr key={`skeleton-${index}`} className="product-studio-skeleton"><td><span /></td><td><span /></td><td><span /></td><td><span /></td><td><span /></td><td><span /></td></tr>) : products.length === 0 ? (
                  <tr><td colSpan="6"><div className="product-studio-empty"><i className="fa-solid fa-box-open" aria-hidden="true" /><h3>No products found</h3><p>Try changing or clearing the current filters.</p><button type="button" onClick={() => { setSearch(""); setCategoryFilter("All"); setStockFilter("All"); setAdminSort("newest"); setAdminPage(1); }}>Clear filters</button></div></td></tr>
                ) : visibleAdminProducts.map((product) => {
                  const stock = Number(product.stock || 0);
                  const stockLabel = stock <= 0 ? "Out of stock" : stock <= 5 ? "Low stock" : "In stock";
                  return <tr key={product.id} className={selectedProductSet.has(product.id) ? "is-selected" : ""}>
                    <td className="product-studio-select"><input type="checkbox" checked={selectedProductSet.has(product.id)} onChange={() => toggleProductSelection(product.id)} aria-label={`Select ${product.name}`} /></td>
                    <td><div className="product-studio-product"><img src={product.image || catalogPlaceholderImage} alt="" loading="lazy" onError={handleCatalogImageError} /><div><strong title={product.name}>{product.name}</strong><span>{product.brand || "Andaaz"}</span></div></div></td>
                    <td><span className="product-studio-category">{product.category || "Uncategorized"}</span></td>
                    <td className="product-studio-price">{money(product.price)}</td>
                    <td><span className={`product-studio-stock ${stock <= 0 ? "is-out" : stock <= 5 ? "is-low" : "is-in"}`}><i aria-hidden="true" />{stockLabel} <b>{stock}</b></span></td>
                    <td><div className="product-studio-tools"><Link to={`/products/${product.id}`} aria-label={`View ${product.name}`} title="View product"><i className="fa-regular fa-eye" /></Link><button type="button" onClick={() => openEditor(product)} aria-label={`Edit ${product.name}`} title="Edit product"><i className="fa-solid fa-pen" /></button><button className="is-delete" type="button" onClick={() => removeProduct(product.id)} aria-label={`Delete ${product.name}`} title="Delete product"><i className="fa-solid fa-trash" /></button></div></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>

          {!loadingProducts && products.length > 0 && <nav className="product-studio-pagination" aria-label="Product pages"><span>Page {adminPage} of {totalPages}</span><div><button type="button" onClick={() => setAdminPage((page) => Math.max(1, page - 1))} disabled={adminPage === 1} aria-label="Previous page"><i className="fa-solid fa-chevron-left" /></button>{paginationPages.map((page, index) => <React.Fragment key={page}>{index > 0 && page - paginationPages[index - 1] > 1 && <span className="product-studio-ellipsis">…</span>}<button type="button" className={page === adminPage ? "is-current" : ""} onClick={() => setAdminPage(page)} aria-current={page === adminPage ? "page" : undefined}>{page}</button></React.Fragment>)}<button type="button" onClick={() => setAdminPage((page) => Math.min(totalPages, page + 1))} disabled={adminPage === totalPages} aria-label="Next page"><i className="fa-solid fa-chevron-right" /></button></div></nav>}
        </section>
      </section>
      {(showForm || editingId) && (
        <div className="product-modal-backdrop" onClick={resetForm}>
          <div onClick={(event) => event.stopPropagation()}>
            {productForm}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
