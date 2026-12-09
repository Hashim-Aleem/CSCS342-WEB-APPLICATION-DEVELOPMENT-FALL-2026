import { Navigate, useLocation } from "react-router-dom";
import { useAuthUser } from "../context/AuthContext";

// This only hides pages. The real protection is in Django's permissions.
export default function Protected({ admin = false, children }) {
  const { loading, user, profile } = useAuthUser();
  const location = useLocation();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && profile?.role !== "admin") return <Navigate to="/" replace />;
  return children;
}
