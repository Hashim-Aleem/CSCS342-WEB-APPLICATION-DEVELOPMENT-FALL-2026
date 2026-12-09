import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthUser } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { fetchMyOrders, fetchWishlist } from "../services/catalogApi";
import DirectionLink from "./DirectionLink";
import NavMotionLink from "./NavMotionLink";
import NotificationBell from "./NotificationBell";

export default function AccountLayout({ active, children }) {
  const { user, profile, logout: signOut } = useAuthUser();
  const { count: cartCount } = useCart();
  const navigate = useNavigate();
  const [counts, setCounts] = useState({ orders: 0, wishlist: 0 });

  useEffect(() => {
    async function loadCounts() {
      if (!user) return;
      const [orders, wishlist] = await Promise.all([fetchMyOrders(), fetchWishlist()]);
      setCounts({ orders: orders.length, wishlist: wishlist.length });
    }
    loadCounts().catch(console.error);
  }, [user?.id]);

  async function logout(event) {
    event.preventDefault();
    await signOut();
    navigate("/login");
  }

  const links = [
    ["profile", "/profile", "fa-user", "My Profile"],
    ["orders", "/profile/orders", "fa-bag-shopping", "My Orders"],
    ["wishlist", "/profile/wishlist", "fa-heart", "Wishlist"],
    ["cart", "/cart", "fa-cart-shopping", "Shopping Cart"]
  ];
  const activeIndex = Math.max(links.findIndex(([key]) => key === active), 0);
  const displayName = profile?.name || user?.email?.split("@")[0] || "Andaaz Customer";
  const firstName = displayName.trim().split(/\s+/)[0] || "there";
  const missingProfileFields = [profile?.name, profile?.phone, profile?.city, profile?.address].filter((value) => !String(value || "").trim()).length;

  return (
    <>
      <header className="account-topbar">
        <NavMotionLink to="/" className="account-logo">Andaaz</NavMotionLink>
        <nav>
          <NavMotionLink to="/">Home</NavMotionLink>
          <NavMotionLink to="/collections">Collections</NavMotionLink>
          <NavMotionLink to="/cart">Cart</NavMotionLink>
          <NotificationBell />
          <a href="#" onClick={logout}>Logout</a>
        </nav>
      </header>

      <main className="profile-container account-container">
        <aside className="profile-sidebar account-sidebar">
          <nav className="account-nav-card" aria-label="Account navigation">
          <ul>
            {links.map(([key, to, icon, label], index) => (
              <li className={active === key ? "active" : ""} key={key}>
                <DirectionLink to={to} icon={icon} currentIndex={activeIndex} targetIndex={index} aria-current={active === key ? "page" : undefined}>{label}</DirectionLink>
              </li>
            ))}
          </ul>
          <button className="account-logout" type="button" onClick={logout}><i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />Log out</button>
          </nav>

          {profile?.role === "admin" && (
            <div id="adminMenu">
              <h3>Admin Panel</h3>
              <ul>
                <li><Link to="/admin/dashboard">Dashboard</Link></li>
                <li><Link to="/admin/products">Products</Link></li>
              </ul>
            </div>
          )}
        </aside>

        <section className="account-main">
          <section className={`account-hero account-banner ${active === "profile" ? "account-banner-profile" : "account-banner-compact"}`}>
            <svg className="account-banner-arches" viewBox="0 0 360 260" aria-hidden="true"><path d="M60 260V130a120 120 0 01240 0v130" /><path d="M100 260V135a80 80 0 01160 0v125" /><path d="M140 260V140a40 40 0 0180 0v120" /></svg>
            {active === "profile" && <div className="account-banner-avatar">{displayName.charAt(0).toUpperCase()}</div>}
            <div className="account-banner-copy">
              <p className="dashboard-eyebrow">Account</p>
              {active === "profile" ? <><h1>Hello, <em>{firstName}</em></h1><p>{user?.email || ""}</p></> : <><h1>{active === "orders" ? <>Your <em>orders</em></> : <>Your <em>wishlist</em></>}</h1><p>{active === "orders" ? "Review your purchases and delivery updates." : "Keep the pieces you love close at hand."}</p></>}
            </div>
            {active === "profile" && (missingProfileFields === 0 ? <span className="profile-complete complete"><i className="fa-solid fa-check" aria-hidden="true" />Profile complete</span> : <a className="profile-complete incomplete" href="#profile-name">Complete your profile ({missingProfileFields})</a>)}
          </section>

          {active === "profile" && <section className="account-stats">
            <Link to="/profile/orders"><span><i className="fa-solid fa-bag-shopping" aria-hidden="true" />Orders</span><strong>{counts.orders}</strong><small>View orders <i className="fa-solid fa-arrow-right" aria-hidden="true" /></small></Link>
            <Link to="/profile/wishlist"><span><i className="fa-solid fa-heart" aria-hidden="true" />Wishlist</span><strong>{counts.wishlist}</strong><small>View saved items <i className="fa-solid fa-arrow-right" aria-hidden="true" /></small></Link>
            <Link to="/cart"><span><i className="fa-solid fa-bag-shopping" aria-hidden="true" />Cart items</span><strong>{cartCount}</strong><small>Go to cart <i className="fa-solid fa-arrow-right" aria-hidden="true" /></small></Link>
          </section>}

          {children}
        </section>
      </main>
    </>
  );
}
