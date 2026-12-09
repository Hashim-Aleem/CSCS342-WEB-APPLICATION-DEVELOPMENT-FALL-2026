import { Link, useNavigate } from "react-router-dom";
import { useAuthUser } from "../context/AuthContext";
import DirectionLink from "./DirectionLink";
import NotificationBell from "./NotificationBell";

export default function AdminLayout({ active, children }) {
  const { logout: signOut } = useAuthUser();
  const navigate = useNavigate();
  async function logout(event) {
    event.preventDefault();
    await signOut();
    navigate("/login");
  }

  const links = [
    ["dashboard", "/admin/dashboard", "fa-house", "Dashboard"],
    ["products", "/admin/products", "fa-box", "Products"],
    ["categories", "/admin/categories", "fa-tags", "Categories"],
    ["orders", "/admin/orders", "fa-cart-shopping", "Orders"],
    ["customers", "/admin/customers", "fa-users", "Customers"]
  ];
  const activeIndex = Math.max(links.findIndex(([key]) => key === active), 0);

  return (
    <div className="admin-container">
      <aside className="admin-sidebar">
        <div className="logo">
          <Link to="/" className="brand-logo">
            Andaaz
          </Link>
          <span>Admin Panel</span>
        </div>

        <ul>
          {links.map(([key, to, icon, text], index) => (
            <li className={active === key ? "active" : ""} key={key}>
              <DirectionLink to={to} icon={icon} currentIndex={activeIndex} targetIndex={index}>
                {text}
              </DirectionLink>
            </li>
          ))}

          <li><NotificationBell className="admin-bell" /></li>

          <li>
            <a href="#" onClick={logout}>
              <i className="fa-solid fa-right-from-bracket" />
              Logout
            </a>
          </li>
        </ul>
      </aside>

      <main className="main-content">{children}</main>
    </div>
  );
}

export function AdminPageShell({ active, eyebrow, title, description, action, children }) {
  return (
    <AdminLayout active={active}>
      <section className="admin-page-hero">
        <div>
          <p className="dashboard-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        {action}
      </section>
      {children}
    </AdminLayout>
  );
}
