import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import CategoriesAdmin from "./admin/CategoriesAdmin";
import CustomersAdmin from "./admin/CustomersAdmin";
import Dashboard from "./admin/Dashboard";
import OrdersAdmin from "./admin/OrdersAdmin";
import ProductsAdmin from "./admin/ProductsAdmin";
import PageLoader from "./components/PageLoader";
import Protected from "./components/Protected";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Collections from "./pages/Collections";
import Home from "./pages/Home";
import Login from "./pages/Login";
import MyOrders from "./pages/MyOrders";
import NotFound from "./pages/NotFound";
import ProductDetail from "./pages/ProductDetail";
import Profile from "./pages/Profile";
import SearchResults from "./pages/SearchResults";
import Signup from "./pages/Signup";
import Wishlist from "./pages/Wishlist";

// Each Route connects a web address to a page.
export default function App() {
  const location = useLocation();

  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);

  return (
    <>
      <PageLoader pathname={location.pathname} />
      <Routes>
        {/* Everyone */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/collections" element={<Collections />} />
        <Route path="/search" element={<SearchResults />} />
        <Route path="/products/:id" element={<ProductDetail />} />

        {/* Logged-in customers */}
        <Route path="/cart" element={<Protected><Cart /></Protected>} />
        <Route path="/checkout" element={<Protected><Checkout /></Protected>} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />
        <Route path="/profile/orders" element={<Protected><MyOrders /></Protected>} />
        <Route path="/profile/wishlist" element={<Protected><Wishlist /></Protected>} />

        {/* Admins only */}
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<Protected admin><Dashboard /></Protected>} />
        <Route path="/admin/products" element={<Protected admin><ProductsAdmin /></Protected>} />
        <Route path="/admin/categories" element={<Protected admin><CategoriesAdmin /></Protected>} />
        <Route path="/admin/orders" element={<Protected admin><OrdersAdmin /></Protected>} />
        <Route path="/admin/customers" element={<Protected admin><CustomersAdmin /></Protected>} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
