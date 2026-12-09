import { useEffect, useState } from "react";
import { AdminPageShell } from "../components/AdminLayout";
import { createCategory, deleteCategory, fetchCategories, updateCategory } from "../services/catalogApi";

export default function CategoriesAdmin() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadCategories() {
    try {
      setCategories(await fetchCategories());
    } catch (problem) {
      setError(problem.message);
    }
  }

  useEffect(() => { loadCategories(); }, []);

  function startEditing(category) {
    setError("");
    setSuccess("");
    setEditingId(category.id);
    setName(category.name);
  }

  function resetForm() {
    setError("");
    setSuccess("");
    setEditingId(null);
    setName("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!name.trim()) return setError("Enter a category name.");
    try {
      if (editingId) await updateCategory(editingId, name.trim());
      else await createCategory(name.trim());
      resetForm();
      setSuccess("Category saved.");
      loadCategories();
    } catch (problem) {
      setError(problem.fields?.name ? problem.fields.name[0] : problem.message);
    }
  }

  async function remove(category) {
    if (!window.confirm(`Delete the category "${category.name}"?`)) return;
    resetForm();
    try {
      await deleteCategory(category.id);
      setSuccess(`${category.name} was deleted.`);
      loadCategories();
    } catch (problem) {
      setError(problem.message);
    }
  }

  return (
    <AdminPageShell active="categories" eyebrow="Catalog" title="Categories" description="Group your products so customers can find them.">
      <section className="admin-panel">
        <form className="category-form" onSubmit={submit}>
          <input aria-label="Category name" placeholder="Category name" maxLength="60" value={name} onChange={(event) => setName(event.target.value)} />
          <button className="product-studio-new" type="submit">{editingId ? "Save changes" : "Add category"}</button>
          {editingId && <button className="customer-edit-btn" type="button" onClick={resetForm}>Cancel</button>}
        </form>
        {error && <p className="catalog-notice" role="alert">{error}</p>}
        {success && <p className="catalog-notice" role="status">{success}</p>}
        <div className="simple-table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Products</th><th>Actions</th></tr></thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <td>{category.name}</td>
                  <td>{category.product_count}</td>
                  <td>
                    <button className="customer-edit-btn" type="button" onClick={() => startEditing(category)}><i className="fa-solid fa-pen" /> Edit</button>{" "}
                    <button className="customer-edit-btn" type="button" onClick={() => remove(category)}><i className="fa-solid fa-trash" /> Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminPageShell>
  );
}
