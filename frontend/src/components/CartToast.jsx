import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCartToast } from "./CartToastContext";
import "../styles/cartToast.css";

const TOAST_DURATION = 4000;
const EXIT_DURATION = 250;

function formatPrice(price) {
  const amount = Number(price);
  return Number.isFinite(amount) ? `PKR ${amount.toLocaleString()}` : `PKR ${price || 0}`;
}

function SuccessIcon() {
  return <svg className="cart-toast__success-icon" viewBox="0 0 24 24" aria-hidden="true">
    <circle className="cart-toast__success-circle" cx="12" cy="12" r="9" />
    <path className="cart-toast__success-check" d="m8 12 2.5 2.5L16 9" />
  </svg>;
}

export default function CartToast() {
  const { toast, clearCartToast } = useCartToast();
  const timeoutRef = useRef(null);
  const exitTimeoutRef = useRef(null);
  const remainingRef = useRef(TOAST_DURATION);
  const startedAtRef = useRef(0);
  const hoveringRef = useRef(false);
  const focusedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [leavingId, setLeavingId] = useState(null);

  const clearTimers = useCallback(() => {
    window.clearTimeout(timeoutRef.current);
    window.clearTimeout(exitTimeoutRef.current);
  }, []);

  const dismiss = useCallback((id) => {
    window.clearTimeout(timeoutRef.current);
    setPaused(false);
    setLeavingId(id);
    exitTimeoutRef.current = window.setTimeout(() => clearCartToast(id), EXIT_DURATION);
  }, [clearCartToast]);

  const startTimer = useCallback((id) => {
    if (remainingRef.current <= 0) {
      dismiss(id);
      return;
    }
    startedAtRef.current = window.performance.now();
    timeoutRef.current = window.setTimeout(() => dismiss(id), remainingRef.current);
  }, [dismiss]);

  const pauseTimer = useCallback(() => {
    if (!toast || leavingId === toast.id || !startedAtRef.current) return;
    window.clearTimeout(timeoutRef.current);
    remainingRef.current = Math.max(0, remainingRef.current - (window.performance.now() - startedAtRef.current));
    startedAtRef.current = 0;
    setPaused(true);
  }, [leavingId, toast]);

  const resumeTimer = useCallback(() => {
    if (!toast || leavingId === toast.id || hoveringRef.current || focusedRef.current || startedAtRef.current) return;
    setPaused(false);
    startTimer(toast.id);
  }, [leavingId, startTimer, toast]);

  useEffect(() => {
    if (!toast) return undefined;
    clearTimers();
    remainingRef.current = TOAST_DURATION;
    startedAtRef.current = 0;
    hoveringRef.current = false;
    focusedRef.current = false;
    setPaused(false);
    setLeavingId(null);
    startTimer(toast.id);
    return clearTimers;
  }, [clearTimers, startTimer, toast?.id]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  if (!toast) return null;
  const isLeaving = leavingId === toast.id;

  return <aside
    className={`cart-toast${paused ? " cart-toast--paused" : ""}${isLeaving ? " cart-toast--leaving" : ""}`}
    key={toast.id}
    role="status"
    aria-live="polite"
    aria-atomic="true"
    onMouseEnter={() => { hoveringRef.current = true; pauseTimer(); }}
    onMouseLeave={() => { hoveringRef.current = false; resumeTimer(); }}
    onFocusCapture={() => { focusedRef.current = true; pauseTimer(); }}
    onBlurCapture={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) {
        focusedRef.current = false;
        resumeTimer();
      }
    }}
  >
    <div className="cart-toast__header">
      <SuccessIcon />
      <strong>Added to your bag</strong>
      <button type="button" onClick={() => dismiss(toast.id)} aria-label="Dismiss">
        <i className="fa-solid fa-xmark" aria-hidden="true" />
      </button>
    </div>
    <div className="cart-toast__body">
      <img src={toast.image || "/product-placeholder.svg"} alt="" />
      <div>
        <p className="cart-toast__name">{toast.name}</p>
        <p className="cart-toast__meta">Size {toast.size || "-"} <span aria-hidden="true">·</span> Qty {toast.quantity}</p>
        <p className="cart-toast__price">{formatPrice(toast.price)}</p>
      </div>
    </div>
    <div className="cart-toast__actions">
      <Link to="/cart">View Cart</Link>
      <Link to="/checkout">Checkout</Link>
    </div>
    <span className="cart-toast__progress" aria-hidden="true" />
  </aside>;
}
