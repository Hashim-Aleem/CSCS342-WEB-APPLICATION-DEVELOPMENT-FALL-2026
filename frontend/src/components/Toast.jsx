import { Link } from "react-router-dom";

export default function Toast({ message, type = "success", actionLabel = "View Cart", actionTo = "/cart", onClose }) {
  return (
    <div className={`toast ${type}`} role="status" aria-live="polite">
      <i className={`fa-solid ${type === "success" ? "fa-circle-check" : "fa-circle-exclamation"}`} />
      <div>
        <strong>{type === "success" ? "Success" : "Notice"}</strong>
        <p>{message}</p>
      </div>
      {type === "success" && <Link to={actionTo}>{actionLabel}</Link>}
      <button onClick={onClose} aria-label="Close notification">
        <i className="fa-solid fa-xmark" />
      </button>
    </div>
  );
}
