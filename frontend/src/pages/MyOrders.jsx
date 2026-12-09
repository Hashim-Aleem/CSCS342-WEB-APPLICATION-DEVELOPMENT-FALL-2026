import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import AccountLayout from "../components/AccountLayout";
import OrderProgress from "../components/OrderProgress";
import { useAuthUser } from "../context/AuthContext";
import { cancelOrder, fetchMyOrders } from "../services/catalogApi";
import { money } from "../utils/store";

export default function MyOrders() {
  const { user } = useAuthUser();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cancellingId, setCancellingId] = useState(null);

  async function loadOrders() {
    try {
      setOrders(await fetchMyOrders());
      setError("");
    } catch (problem) {
      setError(problem.message);
    } finally {
      setLoading(false);
    }
  }

  // Load the orders now, and check for a new status every 15 seconds.
  useEffect(() => {
    if (!user) return undefined;
    loadOrders();
    const timer = window.setInterval(loadOrders, 15000);
    return () => window.clearInterval(timer);
  }, [user?.id]);

  async function cancel(order) {
    if (!window.confirm(`Cancel order ${order.orderNumber}? This cannot be undone.`)) return;
    setCancellingId(order.id);
    let problemText = "";
    try {
      await cancelOrder(order.id);
    } catch (problem) {
      problemText = problem.message;
    }
    await loadOrders();
    if (problemText) setError(problemText);
    setCancellingId(null);
  }

  return (
    <AccountLayout active="orders">
      <section className="account-panel">
        <div className="panel-header">
          <div>
            <p className="dashboard-eyebrow">Purchases</p>
            <h2>Order History</h2>
          </div>
          <span>{orders.length} orders</span>
        </div>
        {location.state?.orderNumber && <p className="catalog-notice" role="status">Thank you! Order {location.state.orderNumber} has been placed.</p>}
        {error && <p className="catalog-notice" role="alert">{error}</p>}
        <div className="account-table-wrap"><table className="account-table">
          <thead><tr><th>Order</th><th>Items</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            {orders.length === 0 ? <tr><td colSpan="5" className="empty">{loading ? "Loading..." : "No orders found"}</td></tr> : orders.map((order) => (
              <tr key={order.id}>
                <td><span className="order-id">{order.orderNumber}</span></td>
                <td>{order.items.map((item) => <div key={item.id}>{item.quantity} × {item.name} {item.size && `(${item.size})`}</div>)}</td>
                <td>{new Date(order.created_at).toLocaleDateString("en-PK")}</td>
                <td>{money(order.total)}</td>
                <td>
                  <OrderProgress status={order.status} />
                  {order.status === "Pending" && <button type="button" className="cancel-order" disabled={cancellingId === order.id} onClick={() => cancel(order)}>Cancel order</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>
    </AccountLayout>
  );
}
