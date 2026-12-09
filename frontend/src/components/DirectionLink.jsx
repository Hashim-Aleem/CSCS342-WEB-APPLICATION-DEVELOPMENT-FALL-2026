import { Link } from "react-router-dom";

export default function DirectionLink({ to, icon, children, currentIndex, targetIndex, ...linkProps }) {
  function handleClick() {
    if (targetIndex === currentIndex) return;
    document.documentElement.dataset.pageDirection = targetIndex > currentIndex ? "down" : "up";
    window.clearTimeout(DirectionLink.timer);
    DirectionLink.timer = window.setTimeout(() => {
      delete document.documentElement.dataset.pageDirection;
    }, 650);
  }

  return (
    <Link to={to} onClick={handleClick} {...linkProps}>
      {icon && <i className={`fa-solid ${icon}`} />}
      {children}
    </Link>
  );
}
