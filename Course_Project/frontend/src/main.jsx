import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/poppins/300.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "./styles/styles.css";
import "./styles/products-admin.css";
import "./styles/orders-admin.css";
import "./styles/accounts-settings-admin.css";
import "./styles/account-pages.css";
import "./styles/menuDrawer.css";
import "./styles/homeExperience.css";
import "./styles/checkout.css";
import "./styles/analytics.css";
import "./styles/project.css";
import App from "./App";
import CartToast from "./components/CartToast";
import { CartToastProvider } from "./components/CartToastContext";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";

// Start React inside <div id="root"> in index.html.
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <CartProvider>
        <CartToastProvider>
          <App />
          <CartToast />
        </CartToastProvider>
      </CartProvider>
    </AuthProvider>
  </BrowserRouter>
);
