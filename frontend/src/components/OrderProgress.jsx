const STEPS = ["Pending", "Processing", "Completed"];

// Shows how far an order has got: Pending -> Processing -> Completed.
export default function OrderProgress({ status }) {
  const current = STEPS.indexOf(status);

  // Cancelled, Refused and Returned orders have no steps.
  if (current === -1) {
    return <span className={`status ${status.toLowerCase()}`}>{status}</span>;
  }

  return (
    <ol className="order-progress" aria-label={`Order status: ${status}`}>
      {STEPS.map((step, index) => {
        let className = "";
        if (index <= current) className = "done";
        return <li key={step} className={className} aria-current={index === current ? "step" : undefined}>{step}</li>;
      })}
    </ol>
  );
}
