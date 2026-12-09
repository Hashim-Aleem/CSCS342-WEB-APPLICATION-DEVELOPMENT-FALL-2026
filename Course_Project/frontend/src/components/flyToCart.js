export function flyToCart(fromElement, toElement) {
  if (!fromElement || !toElement || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const from = fromElement.getBoundingClientRect();
  const to = toElement.getBoundingClientRect();
  const startX = from.left + from.width / 2;
  const startY = from.top + from.height / 2;
  const endX = to.left + to.width / 2;
  const endY = to.top + to.height / 2;
  const dot = document.createElement("span");
  dot.className = "fly-to-cart-dot";
  dot.setAttribute("aria-hidden", "true");
  dot.style.left = `${startX - 9}px`;
  dot.style.top = `${startY - 9}px`;
  document.body.appendChild(dot);

  const distanceX = endX - startX;
  const distanceY = endY - startY;
  const animation = dot.animate([
    { transform: "translate(0, 0) scale(1)", offset: 0 },
    { transform: `translate(${distanceX * 0.44}px, ${distanceY * 0.2 - 54}px) scale(.76)`, offset: 0.46 },
    { transform: `translate(${distanceX}px, ${distanceY}px) scale(.45)`, offset: 1 }
  ], { duration: 600, easing: "cubic-bezier(.2,.75,.25,1)", fill: "forwards" });

  animation.finished.catch(() => undefined).finally(() => {
    dot.remove();
    window.dispatchEvent(new CustomEvent("andaaz:cart-arrived"));
  });
}
