import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import AuthShell, { Field } from "../components/AuthShell";
import { useAuthUser } from "../context/AuthContext";

export default function Login() {
  const { user, profile, login } = useAuthUser();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  // After login, go back to the page the visitor wanted. Admins go to the dashboard.
  if (user) {
    let target = "/";
    if (location.state?.from) target = location.state.from;
    else if (profile.role === "admin") target = "/admin/dashboard";
    return <Navigate to={target} replace />;
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await login(form.email.trim(), form.password);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  return <AuthShell title="Welcome" subtitle="Login to your account" message={message}>
    <form onSubmit={submit}>
      <Field label="Email" type="email" value={form.email} onChange={(email) => setForm({ ...form, email })} placeholder="Enter your email" />
      <Field label="Password" type="password" value={form.password} onChange={(password) => setForm({ ...form, password })} placeholder="Enter password" />
      <button disabled={saving}>{saving ? "Logging in..." : "Login"}</button>
    </form>
    <p className="signup">Don't have an account? <Link to="/signup" state={location.state}>Create One</Link></p>
  </AuthShell>;
}
