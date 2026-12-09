import { useEffect, useState } from "react";
import { AdminPageShell } from "../components/AdminLayout";
import { fetchAdminOrders, updateAdminOrderStatus } from "../services/catalogApi";
import { catalogPlaceholderImage, handleCatalogImageError, money } from "../utils/store";

// Orders with these statuses cannot be changed any more.
const CLOSED = ["Cancelled", "Refused", "Returned"];

export default function OrdersAdmin() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [orderError, setOrderError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const selectedOrder = orders.find((order) => order.id === selectedOrderId);

  const statusOptions = ["Pending", "Processing", "Completed", "Cancelled", "Refused", "Returned"];
  const normalizedStatus = (order) => String(order.status || "Pending").toLowerCase();
  const formatOrderDate = (order, includeTime = false) => {
    const value = new Date(order.created_at);
    return value.toLocaleDateString("en-PK", includeTime ? { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" });
  };
  const orderItems = (order) => order.items;
  const getItemCount = (order) => orderItems(order).reduce((sum, item) => sum + item.quantity, 0);

  async function loadOrders() {
    try {
      setOrders(await fetchAdminOrders());
      setOrderError("");
    } catch (error) {
      setOrderError(error.message);
    } finally {
      setLoadingOrders(false);
    }
  }

  // Load the orders now, and check for new ones every 15 seconds.
  useEffect(() => {
    loadOrders();
    const timer = window.setInterval(loadOrders, 15000);
    return () => window.clearInterval(timer);
  }, []);

  async function changeStatus(id, nextStatus) {
    if (CLOSED.includes(nextStatus) && !window.confirm(`Mark this order as ${nextStatus}? It cannot be reopened.`)) return;
    setUpdatingOrderId(id);
    setOrderError("");
    try {
      const updatedOrder = await updateAdminOrderStatus(id, nextStatus);
      setOrders((current) => current.map((order) => order.id === id ? updatedOrder : order));
    } catch (error) {
      setOrderError(error.message || "Unable to update order status.");
    } finally {
      setUpdatingOrderId("");
    }
  }

  const filtered = orders.filter((order) => {
    const matchesStatus = statusFilter === "all" || normalizedStatus(order) === statusFilter;
    const text = `${order.orderNumber} ${order.id} ${order.customerName || ""} ${order.email || ""}`.toLowerCase();
    return matchesStatus && text.includes(search.trim().toLowerCase());
  });
  const revenue = orders.filter((order) => !CLOSED.includes(order.status)).reduce((sum, order) => sum + Number(order.total || 0), 0);
  const pending = orders.filter((order) => normalizedStatus(order) === "pending").length;
  const processing = orders.filter((order) => normalizedStatus(order) === "processing").length;
  const completed = orders.filter((order) => normalizedStatus(order) === "completed").length;

  return (
    <AdminPageShell
      active="orders"
      eyebrow="Fulfillment"
      title="Orders"
      description="Track incoming customer orders and keep every fulfillment stage moving."
      action={<button type="button" className="orders-refresh" onClick={loadOrders} disabled={loadingOrders}><i className={`fa-solid fa-rotate ${loadingOrders ? "fa-spin" : ""}`} /> Refresh</button>}
    >
      <section className="order-stats">
        <button type="button" className={statusFilter === "all" ? "active" : ""} onClick={() => setStatusFilter("all")}><span>All orders</span><strong>{orders.length}</strong><small>{money(revenue)} total</small></button>
        <button type="button" className={statusFilter === "pending" ? "active pending" : "pending"} onClick={() => setStatusFilter("pending")}><span>Needs review</span><strong>{pending}</strong><small>New orders waiting</small></button>
        <button type="button" className={statusFilter === "processing" ? "active processing" : "processing"} onClick={() => setStatusFilter("processing")}><span>In progress</span><strong>{processing}</strong><small>Being prepared</small></button>
        <button type="button" className={statusFilter === "completed" ? "active completed" : "completed"} onClick={() => setStatusFilter("completed")}><span>Completed</span><strong>{completed}</strong><small>Delivered orders</small></button>
      </section>

      <section className="orders-workspace">
        <div className="orders-workspace-head">
          <div>
            <p className="dashboard-eyebrow">Order Queue</p>
            <h2>{statusFilter === "all" ? "All Orders" : `${statusFilter[0].toUpperCase()}${statusFilter.slice(1)} Orders`}</h2>
            <p>{filtered.length} {filtered.length === 1 ? "order" : "orders"} shown</p>
          </div>
          <div className="orders-tools">
            <label className="orders-search"><i className="fa-solid fa-magnifying-glass" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order, customer or email" /></label>
            <select className="admin-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter orders by status">
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="refused">Refused</option>
              <option value="returned">Returned</option>
            </select>
          </div>
        </div>
        {orderError && <p className="orders-error"><i className="fa-solid fa-circle-exclamation" /> {orderError}</p>}
        <div className="orders-table-wrap">
          <table className="orders-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Update</th><th /></tr></thead>
            <tbody>
              {loadingOrders ? <tr><td colSpan="7" className="orders-empty"><i className="fa-solid fa-spinner fa-spin" /> Loading orders...</td></tr> : filtered.length === 0 ? <tr><td colSpan="7" className="orders-empty"><i className="fa-solid fa-bag-shopping" /> No orders match this view.</td></tr> : filtered.map((order) => (
                <tr key={order.id}>
                  <td><strong className="orders-number">{order.orderNumber}</strong><small>{formatOrderDate(order)}</small></td>
                  <td><strong>{order.customerName || "Customer"}</strong><small>{order.email || "No email provided"}</small></td>
                  <td><span className="orders-item-count">{getItemCount(order)} {getItemCount(order) === 1 ? "item" : "items"}</span></td>
                  <td className="orders-total">{money(order.total)}</td>
                  <td><span className={`status ${normalizedStatus(order)}`}>{order.status || "Pending"}</span></td>
                  <td><select className="row-select" aria-label={`Status of ${order.orderNumber}`} value={order.status} disabled={updatingOrderId === order.id || CLOSED.includes(order.status)} onChange={(event) => changeStatus(order.id, event.target.value)}>{statusOptions.map((option) => <option key={option}>{option}</option>)}</select></td>
                  <td><button type="button" className="order-view-btn" onClick={() => setSelectedOrderId(order.id)} aria-label={`View order ${order.orderNumber}`}><i className="fa-solid fa-arrow-right" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {selectedOrder && (
        <div className="order-modal-backdrop" onClick={() => setSelectedOrderId(null)}>
          <section className="order-modal" onClick={(event) => event.stopPropagation()} aria-label="Order details">
            <button type="button" className="order-modal-close" onClick={() => setSelectedOrderId(null)} aria-label="Close order details"><i className="fa-solid fa-xmark" /></button>
            <p className="dashboard-eyebrow">Order details</p>
            <h2>{selectedOrder.orderNumber}</h2>
            <p className="order-modal-date">Placed {formatOrderDate(selectedOrder, true)}</p>
            <div className="order-modal-meta"><div><span>Customer</span><strong>{selectedOrder.customerName || "Customer"}</strong><small>{selectedOrder.email || "No email provided"}</small></div><div><span>Fulfillment</span><select className="row-select" value={selectedOrder.status || "Pending"} disabled={updatingOrderId === selectedOrder.id || CLOSED.includes(selectedOrder.status)} onChange={(event) => changeStatus(selectedOrder.id, event.target.value)}>{statusOptions.map((option) => <option key={option}>{option}</option>)}</select></div></div>
            {(selectedOrder.phone || selectedOrder.address) && <div className="order-modal-delivery"><span>Delivery details</span>{selectedOrder.phone && <strong><i className="fa-solid fa-phone" aria-hidden="true" />{selectedOrder.phone}</strong>}{selectedOrder.address && <p><i className="fa-solid fa-location-dot" aria-hidden="true" />{[selectedOrder.address, selectedOrder.city].filter(Boolean).join(", ")}</p>}</div>}
            <div className="order-line-items">
              {orderItems(selectedOrder).length === 0 ? <p>No items.</p> : orderItems(selectedOrder).map((item, index) => <article key={`${item.productId || item.name}-${index}`}><img src={item.image || catalogPlaceholderImage} alt="" onError={handleCatalogImageError} /><div><strong>{item.name || "Product"}</strong><small>{[item.color, item.size].filter(Boolean).join(" / ") || "Standard item"}</small></div><span>{item.quantity || 1} x {money(item.price)}</span></article>)}
            </div>
            <div className="order-modal-total"><span>Total</span><strong>{money(selectedOrder.total)}</strong></div>
          </section>
        </div>
      )}
    </AdminPageShell>
  );
}
