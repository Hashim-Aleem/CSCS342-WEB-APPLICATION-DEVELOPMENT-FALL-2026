import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function NotFound() {
  return <><Navbar solid /><section className="product-detail-page"><div className="account-empty"><i className="fa-solid fa-compass" /><h3>Page not found</h3><p>The page you are looking for does not exist.</p><Link to="/">Go to the home page</Link></div></section></>;
}
