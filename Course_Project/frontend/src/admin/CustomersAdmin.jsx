import { useEffect, useState } from "react";
import { AdminPageShell } from "../components/AdminLayout";
import { fetchCustomers } from "../services/catalogApi";

export default function CustomersAdmin() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCustomers().then(setCustomers).catch((problem) => setError(problem.message)).finally(() => setLoading(false));
  }, []);

  const filtered = customers.filter((customer) => `${customer.name} ${customer.email}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminPageShell active="customers" eyebrow="Accounts" title="Customers" description="Everyone who has registered in the store.">
      <section className="admin-panel">
        <div className="table-header">
          <div>
            <p className="dashboard-eyebrow">Directory</p>
            <h2>Customer List</h2>
          </div>
          <div className="search-box">
            <i className="fa-solid fa-magnifying-glass" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search customers..." aria-label="Search customers" />
          </div>
        </div>
        {error && <p className="catalog-notice" role="alert">{error}</p>}
        <div className="simple-table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>City</th><th>Joined</th><th>Orders</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? <tr><td colSpan="6" className="empty">{loading ? "Loading..." : "No customers found"}</td></tr> : filtered.map((customer) => (
                <tr key={customer.id}>
                  <td>{customer.name}</td>
                  <td>{customer.email}</td>
                  <td>{customer.phone || "-"}</td>
                  <td>{customer.city || "-"}</td>
                  <td>{new Date(customer.date_joined).toLocaleDateString("en-PK")}</td>
                  <td>{customer.order_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminPageShell>
  );
}
