import { useEffect, useState } from "react";
import logo from "../assets/logo.png";

export default function PageLoader({ pathname }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 760);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  if (!visible) return null;

  return (
    <div className="page-loader" role="status" aria-live="polite" aria-label="Loading page">
      <div className="loader-scene">
        <span className="loader-ring" aria-hidden="true" />
        <img className="loader-tab-logo" src={logo} alt="" aria-hidden="true" />
      </div>
    </div>
  );
}
