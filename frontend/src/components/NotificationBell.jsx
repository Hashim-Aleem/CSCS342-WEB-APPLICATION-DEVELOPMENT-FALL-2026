import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useAuthUser } from "../context/AuthContext";
import { fetchNotifications, markNotificationsRead } from "../services/catalogApi";

const CHECK_EVERY = 10000; // 10 seconds

export default function NotificationBell({ className = "" }) {
  const { user, profile } = useAuthUser();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [popup, setPopup] = useState("");
  // The newest notification we have seen. null means "not loaded yet".
  const newestId = useRef(null);

  async function load() {
    try {
      const data = await fetchNotifications();
      setItems(data.items);
      setUnread(data.unread);

      let latest = 0;
      if (data.items.length > 0) latest = data.items[0].id;
      // Show a popup only for something that arrived while this page was open.
      if (newestId.current !== null && latest > newestId.current) setPopup(data.items[0].message);
      newestId.current = latest;
    } catch (error) {
      // Try again in 10 seconds.
    }
  }

  // Ask Django for new notifications every 10 seconds (polling).
  useEffect(() => {
    if (!user?.id) return undefined;
    newestId.current = null;
    load();
    const timer = window.setInterval(load, CHECK_EVERY);
    return () => window.clearInterval(timer);
  }, [user?.id]);

  // Hide the popup after 6 seconds.
  useEffect(() => {
    if (!popup) return undefined;
    const timer = window.setTimeout(() => setPopup(""), 6000);
    return () => window.clearTimeout(timer);
  }, [popup]);

  // The Escape key closes the list.
  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  async function toggle() {
    setPopup("");
    setOpen(!open);
    if (!open && unread > 0) {
      setUnread(0);
      try {
        await markNotificationsRead();
      } catch (error) {
        // The number comes back at the next check.
      }
    }
  }

  let ordersPage = "/profile/orders";
  if (profile?.role === "admin") ordersPage = "/admin/orders";

  let label = "Notifications";
  if (unread > 0) label = `Notifications, ${unread} unread`;

  return (
    <>
      <button type="button" className={`notification-bell ${className}`} onClick={toggle} aria-label={label} aria-expanded={open}>
        <i className="fa-solid fa-bell" aria-hidden="true" />
        {unread > 0 && <span className="notification-count">{unread}</span>}
      </button>

      {/* createPortal draws these on top of the page, outside the menu. */}
      {open && createPortal(
        <>
          <div className="notification-backdrop" onClick={() => setOpen(false)} />
          <section className="notification-panel" aria-label="Notifications">
            <h2>Notifications</h2>
            {items.length === 0 && <p>You have no notifications yet.</p>}
            {items.map((item) => (
              <Link key={item.id} to={ordersPage} onClick={() => setOpen(false)}>
                {item.message}
                <small>{new Date(item.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</small>
              </Link>
            ))}
          </section>
        </>,
        document.body
      )}
      {createPortal(
        <div role="status">
          {popup && <Link className="notification-popup" to={ordersPage} onClick={() => setPopup("")}><i className="fa-solid fa-bell" aria-hidden="true" /> {popup}</Link>}
        </div>,
        document.body
      )}
    </>
  );
}
