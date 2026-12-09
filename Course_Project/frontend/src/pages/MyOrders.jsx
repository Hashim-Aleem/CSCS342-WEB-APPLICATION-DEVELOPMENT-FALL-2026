import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import AccountLayout from "../components/AccountLayout";
import { useAuthUser } from "../context/AuthContext";
import { fetchMyOrders } from "../services/catalogApi";
import { money } from "../utils/store";

export default function MyOrders() {
  const { user } = useAuthUser();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadOrders() {
      if (!user) return;
      setOrders(await fetchMyOrders());
    }
    loadOrders().catch((problem) => setError(problem.message)).finally(() => setLoading(false));
  }, [user?.id]);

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
                <td><span className={`status ${(order.status || "pending").toLowerCase()}`}>{order.status || "Pending"}</span></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>
    </AccountLayout>
  );
}
