

export default function AuthShell({ title, subtitle, children, message, success = false }) {
  return (
    <div className="auth-container">
      <div className="auth-left"><div className="overlay"><h1>ANDAAZ</h1><p>Timeless fashion crafted for modern elegance.</p></div></div>
      <div className="auth-right">
        <div className="auth-box">
          <h2>{title}</h2>
          <p className="subtitle">{subtitle}</p>
          {children}
          {message && <div id="message" className={success ? "message-success" : "message-error"}>{message}</div>}
        </div>
      </div>
    </div>
  );
}

export function Field({ label, value, onChange, type = "text", placeholder = "", readOnly = false, required = true }) {
  return <div className="input-group"><label>{label}</label><input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} readOnly={readOnly} required={required} /></div>;
}
