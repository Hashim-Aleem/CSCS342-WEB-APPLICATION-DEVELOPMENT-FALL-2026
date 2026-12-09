import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import menuPromoImage from "../assets/menu-promo.jpg";
import { useAuthUser } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import NavMotionLink from "./NavMotionLink";
import NotificationBell from "./NotificationBell";

export default function Navbar({ solid = false, overlay = false }) {
  const { user, profile, logout } = useAuthUser();
  const { count: cartCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [cartArrival, setCartArrival] = useState(false);
  const searchInputRef = useRef(null);
  const cartArrivalTimerRef = useRef(null);
  const menuTriggerRef = useRef(null);
  const menuDialogRef = useRef(null);
  const menuTabRefs = useRef({});
  const [menuDepartment, setMenuDepartment] = useState(() => (
    new URLSearchParams(location.search).get("gender") === "men" ? "men" : "women"
  ));

  useEffect(() => {
    const handleCartArrival = () => {
      window.clearTimeout(cartArrivalTimerRef.current);
      setCartArrival(true);
      cartArrivalTimerRef.current = window.setTimeout(() => setCartArrival(false), 350);
    };
    window.addEventListener("andaaz:cart-arrived", handleCartArrival);
    return () => {
      window.removeEventListener("andaaz:cart-arrived", handleCartArrival);
      window.clearTimeout(cartArrivalTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      setScrolled(scrollTop > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      setSearchOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = menuOpen || searchOpen ? "hidden" : "";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [menuOpen, searchOpen]);

  useEffect(() => {
    if (searchOpen) window.setTimeout(() => searchInputRef.current?.focus(), 0);
  }, [searchOpen]);

  useEffect(() => {
    if (menuOpen) {
      setMenuDepartment(new URLSearchParams(location.search).get("gender") === "men" ? "men" : "women");
    }
  }, [location.search, menuOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const focusableSelector = "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])";
    const focusTimer = window.setTimeout(() => menuDialogRef.current?.querySelector("[data-menu-close]")?.focus(), 0);
    const trapFocus = (event) => {
      if (event.key !== "Tab") return;
      const focusable = [...(menuDialogRef.current?.querySelectorAll(focusableSelector) || [])];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trapFocus);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", trapFocus);
      menuTriggerRef.current?.focus();
    };
  }, [menuOpen]);

  async function handleLogout(event) {
    event.preventDefault();
    await logout();
    navigate("/login");
  }

  const accountPath = profile?.role === "admin" ? "/admin/dashboard" : "/profile";
  const collectionLink = (gender, type = "All") => `/collections?gender=${gender}&type=${type}`;
  const displayName = profile?.name || user?.email?.split("@")[0] || "Guest";
  const userInitial = displayName.trim().charAt(0).toUpperCase() || "A";

  function closeMenu() {
    setMenuOpen(false);
  }

  function openMenu() {
    setSearchOpen(false);
    setMenuDepartment(new URLSearchParams(location.search).get("gender") === "men" ? "men" : "women");
    setMenuOpen(true);
  }

  function handleMenuTabKeyDown(event, department) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const departments = ["women", "men"];
    const currentIndex = departments.indexOf(department);
    const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? departments.length - 1 : (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + departments.length) % departments.length;
    const nextDepartment = departments[nextIndex];
    setMenuDepartment(nextDepartment);
    menuTabRefs.current[nextDepartment]?.focus();
  }

  function submitSearch(event) {
    event.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;
    navigate(`/search?q=${encodeURIComponent(query)}`);
    setSearchOpen(false);
  }

  return (
    <>
      <nav className={`navbar ${solid || scrolled || menuOpen || searchOpen ? "scrolled" : ""} ${overlay ? "navbar--overlay" : ""}`}>
        <div className="navbar__inner">
          <ul className="navbar__nav">
          <li className="navbar__menu-item">
            <button ref={menuTriggerRef} className="menu-trigger" type="button" onClick={openMenu} aria-controls="site-menu" aria-label="Open menu" aria-expanded={menuOpen}>
              <i className="fa-solid fa-bars" id="menu_icon" />
              <span>Menu</span>
            </button>
          </li>
          <li>
            <button className="menu-bar-control navbar-search-trigger" type="button" onClick={() => { setMenuOpen(false); setSearchOpen(true); }} aria-controls="site-search" aria-label="Search products" aria-expanded={searchOpen}>
              <i className="fa-solid fa-magnifying-glass" id="search_icon" />
              <span>Search</span>
            </button>
          </li>
          <li className="navbar__collections-item"><NavMotionLink to="/collections" className="navbar__link navbar__collections-link"><i className="fa-solid fa-layer-group" /> Collections</NavMotionLink></li>
          <li>
            <NavMotionLink to="/cart" className={`navbar__link navbar__icon menu-bar-control menu-cart-control${cartArrival ? " menu-cart-control--bump" : ""}`} aria-label="Cart">
              <i className="fa-solid fa-cart-shopping" id="cart" data-cart-icon />
              <span className="navbar__cart-pulse" aria-hidden="true" />
              <span>Cart</span>
              {cartCount > 0 && <span className={`navbar__cart-count${cartArrival ? " navbar__cart-count--bump" : ""}`} aria-label={`${cartCount} items in cart`}>{cartCount}</span>}
            </NavMotionLink>
          </li>
          {user && <li><NotificationBell className="navbar__link navbar__icon menu-bar-control" /></li>}
        </ul>
        <NavMotionLink to="/" className="navbar__brand">ANDAAZ</NavMotionLink>
        <ul className="navbar__actions">
          {user ? (
            <>
              <li className="navbar__account-item"><NavMotionLink to={accountPath} className="navbar__link">{profile?.name || user.email}</NavMotionLink></li>
              <li className="navbar__account-item"><a href="#" onClick={handleLogout} className="navbar__link">Logout</a></li>
            </>
          ) : (
            <li className="navbar__account-item"><NavMotionLink to="/login" className="navbar__link">Login</NavMotionLink></li>
          )}
          </ul>
        </div>
      </nav>

      <div className={`site-search-backdrop ${searchOpen ? "open" : ""}`} onClick={() => setSearchOpen(false)} />
      <section id="site-search" className={`site-search ${searchOpen ? "open" : ""}`} role="dialog" aria-modal="true" aria-hidden={!searchOpen} inert={!searchOpen} aria-label="Search products">
        <form onSubmit={submitSearch}>
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input
            ref={searchInputRef}
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search shirts, trousers, dresses..."
            aria-label="Search products"
          />
          <button className="site-search-submit" type="submit">Search</button>
          <button className="site-search-close" type="button" onClick={() => setSearchOpen(false)} aria-label="Close search">
            <i className="fa-solid fa-xmark" />
          </button>
        </form>
      </section>

      <div className={`menu-backdrop ${menuOpen ? "open" : ""}`} onClick={closeMenu} aria-hidden="true" />
      <aside
        ref={menuDialogRef}
        id="site-menu"
        className={`site-menu ${menuOpen ? "open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Main menu"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        <header className="site-menu-header">
          <NavMotionLink to="/" className="site-menu-logo" onClick={closeMenu}>ANDAAZ</NavMotionLink>
          <button data-menu-close type="button" onClick={closeMenu} aria-label="Close menu"><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
        </header>

        <div className="site-menu-body">
          <NavMotionLink to="/collections" className="menu-promo" onClick={closeMenu}>
            <img src={menuPromoImage} alt="" loading="lazy" />
            <span>
              <small>New season</small>
              <strong>Curated edits for <em>everyday</em> dressing</strong>
              <b>Shop collection <i className="fa-solid fa-arrow-right" aria-hidden="true" /></b>
            </span>
          </NavMotionLink>

          <section className="menu-department-section">
            <div className="menu-department-tabs" role="tablist" aria-label="Shop by department">
              {[['women', 'Women'], ['men', 'Men']].map(([department, label]) => (
                <button
                  aria-controls={`menu-${department}-panel`}
                  aria-selected={menuDepartment === department}
                  className={menuDepartment === department ? "active" : ""}
                  id={`menu-${department}-tab`}
                  key={department}
                  onClick={() => setMenuDepartment(department)}
                  onKeyDown={(event) => handleMenuTabKeyDown(event, department)}
                  ref={(node) => { menuTabRefs.current[department] = node; }}
                  role="tab"
                  tabIndex={menuDepartment === department ? 0 : -1}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
            {[
              ["women", [["New arrivals", collectionLink("women")], ["Shirts & tops", collectionLink("women", "Tops")], ["Pants", collectionLink("women", "Pants")], ["Dresses", collectionLink("women", "Dresses")], ["Shoes", collectionLink("women", "Shoes")]]],
              ["men", [["New arrivals", collectionLink("men")], ["Shirts", collectionLink("men", "Tops")], ["Pants", collectionLink("men", "Pants")], ["Footwear", collectionLink("men", "Shoes")], ["Accessories", collectionLink("men", "Accessories")]]]
            ].map(([department, links]) => (
              <div
                aria-labelledby={`menu-${department}-tab`}
                className="menu-category-list"
                hidden={menuDepartment !== department}
                id={`menu-${department}-panel`}
                key={department}
                role="tabpanel"
              >
                {links.map(([label, to]) => (
                  <NavMotionLink key={label} to={to} onClick={closeMenu}>
                    <span>{label}</span><i className="fa-solid fa-chevron-right" aria-hidden="true" />
                  </NavMotionLink>
                ))}
              </div>
            ))}
          </section>

          <section className="menu-explore-section" aria-labelledby="menu-explore-heading">
            <p id="menu-explore-heading">Explore &amp; account</p>
            <div className="menu-explore-grid">
              {[
                ["Home", "/", "fa-house"],
                ["All collections", "/collections", "fa-layer-group"],
                ["Shopping bag", "/cart", "fa-bag-shopping"],
                ["Wishlist", "/profile/wishlist", "fa-heart"],
                ["My profile", "/profile", "fa-user"],
                ["My orders", "/profile/orders", "fa-box"],
              ].map(([label, to, icon]) => (
                <NavMotionLink
                  aria-current={location.pathname === to ? "page" : undefined}
                  className={location.pathname === to ? "active" : ""}
                  key={label}
                  to={to}
                  onClick={closeMenu}
                >
                  <i className={`fa-solid ${icon}`} aria-hidden="true" />
                  <span>{label}</span>
                  {to === "/cart" && cartCount > 0 && <b>{cartCount}</b>}
                </NavMotionLink>
              ))}
            </div>
          </section>

          {profile?.role === "admin" && (
            <section className="menu-admin-links" aria-label="Admin links">
              <NavMotionLink to="/admin/dashboard" onClick={closeMenu}>Dashboard</NavMotionLink>
              <NavMotionLink to="/admin/products" onClick={closeMenu}>Products</NavMotionLink>
              <NavMotionLink to="/admin/categories" onClick={closeMenu}>Categories</NavMotionLink>
              <NavMotionLink to="/admin/orders" onClick={closeMenu}>Orders</NavMotionLink>
            </section>
          )}
        </div>

        <footer className="site-menu-footer">
          {user ? (
            <div className="menu-user-row">
              <span className="menu-user-avatar" aria-hidden="true">{userInitial}</span>
              <span className="menu-user-copy"><strong title={displayName}>{displayName}</strong><small>Signed in</small></span>
              <button type="button" onClick={(event) => { closeMenu(); handleLogout(event); }}>Log out</button>
            </div>
          ) : (
            <div className="menu-auth-actions">
              <NavMotionLink to="/login" onClick={closeMenu}>Sign in</NavMotionLink>
              <NavMotionLink to="/signup" onClick={closeMenu}>Create account</NavMotionLink>
            </div>
          )}
        </footer>
      </aside>
    </>
  );
}
