import { Link, useLocation } from "react-router-dom";

const navOrder = ["/", "/collections", "/cart", "/profile", "/profile/orders", "/profile/wishlist", "/login", "/signup"];

function getNavIndex(pathname) {
  pathname = pathname.split("?")[0];
  if (pathname.startsWith("/products/")) return navOrder.indexOf("/collections");
  if (pathname.startsWith("/profile/orders")) return navOrder.indexOf("/profile/orders");
  if (pathname.startsWith("/profile/wishlist")) return navOrder.indexOf("/profile/wishlist");
  if (pathname.startsWith("/profile")) return navOrder.indexOf("/profile");
  const exactIndex = navOrder.indexOf(pathname);
  return exactIndex >= 0 ? exactIndex : 0;
}

export default function NavMotionLink({ to, className, children, onClick, ...linkProps }) {
  const location = useLocation();

  function handleClick(event) {
    const currentIndex = getNavIndex(location.pathname);
    const targetIndex = getNavIndex(to);
    if (targetIndex !== currentIndex) {
      document.documentElement.dataset.navDirection = targetIndex > currentIndex ? "right" : "left";
      window.clearTimeout(NavMotionLink.timer);
      NavMotionLink.timer = window.setTimeout(() => {
        delete document.documentElement.dataset.navDirection;
      }, 650);
    }
    onClick?.(event);
  }

  return <Link to={to} className={className} onClick={handleClick} {...linkProps}>{children}</Link>;
}
