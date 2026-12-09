import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import { useAuthUser } from "../context/AuthContext";
import { fetchDashboard } from "../services/catalogApi";
import { money } from "../utils/store";
import { BarList, CHART_COLORS, compactNumber, DonutChart, fullMoney, fullNumber, TrendChart } from "./charts";

function Panel({ eyebrow, title, action, children, className = "" }) {
  return (
    <section className={`ax-panel ${className}`}>
      <header className="ax-panel-head">
        <div>
          {eyebrow && <p>{eyebrow}</p>}
          <h2>{title}</h2>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
function KpiCard({ icon, label, value, color }) {
  return (
    <article className="ax-kpi">
      <header>
        <span className="ax-kpi-icon" style={{ color, background: `${color}14` }}><i className={`fa-solid ${icon}`} /></span>
        <p>{label}</p>
      </header>
      <strong>{value}</strong>
    </article>
  );
}

// Tells the chart which number to draw, and how to write it.
const SALES_SERIES = { key: "net_sales", label: "Daily sales", color: CHART_COLORS[0], axis: compactNumber, format: fullMoney };

export default function Dashboard() {
  const { profile } = useAuthUser();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDashboard().then(setData).catch((problem) => setError(problem.message));
  }, []);

  return (
    <AdminLayout active="dashboard">
      <div className="ax-page">
        <section className="ax-hero">
          <div>
            <p className="ax-eyebrow">Store overview</p>
            <h1>Welcome back, {profile?.name || "Admin"}</h1>
            <p className="ax-sub">Live numbers from your SQLite database.</p>
          </div>
          <div className="ax-hero-actions">
            <Link to="/admin/products" className="ax-btn dark"><i className="fa-solid fa-box" /> Manage products</Link>
          </div>
        </section>

        {error && <p className="catalog-notice" role="alert">{error}</p>}
        {!data && !error && <p className="loading">Loading...</p>}

        {data && (
          <div className="ax-content">
            <section className="ax-kpis">
              <KpiCard icon="fa-sack-dollar" label="Sales" value={money(data.sales)} color={CHART_COLORS[0]} />
              <KpiCard icon="fa-receipt" label="Orders" value={fullNumber(data.orders)} color={CHART_COLORS[3]} />
              <KpiCard icon="fa-shirt" label="Products" value={fullNumber(data.products)} color={CHART_COLORS[2]} />
              <KpiCard icon="fa-users" label="Customers" value={fullNumber(data.customers)} color={CHART_COLORS[1]} />
            </section>
            <Panel eyebrow="Last 15 days" title="Daily sales">
              <TrendChart data={data.daily_sales} series={SALES_SERIES} />
            </Panel>
            <div className="ax-grid halves">
              <Panel eyebrow="Fulfilment" title="Orders by status">
                <DonutChart items={data.status_counts.filter((row) => row.count > 0)} valueKey="count" format={fullNumber} centerLabel="Orders" />
              </Panel>
              <Panel eyebrow="Revenue" title="Sales by category">
                <BarList items={data.category_sales} format={fullMoney} />
              </Panel>
              <Panel eyebrow="Latest" title="Recent orders">
                {data.recent_orders.length === 0 && <div className="ax-empty">No orders yet.</div>}
                <ul className="dashboard-list">
                  {data.recent_orders.map((order) => <li key={order.id}><span>{order.orderNumber} · {order.customerName}</span><strong>{money(order.total)}</strong><span className={`status ${order.status.toLowerCase()}`}>{order.status}</span></li>)}
                </ul>
              </Panel>
              <Panel eyebrow="Inventory" title="Low stock">
                {data.low_stock.length === 0 && <div className="ax-empty">All products are well stocked.</div>}
                <ul className="dashboard-list">
                  {data.low_stock.map((product) => <li key={product.id}><span>{product.name}</span><strong>{product.stock} left</strong></li>)}
                </ul>
              </Panel>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
