import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import AuthShell, { Field } from "../components/AuthShell";
import { useAuthUser } from "../context/AuthContext";

export default function Signup() {
  const { user, profile, register } = useAuthUser();
  const location = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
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
    setMessage("");
    if (form.password !== form.confirmPassword) return setMessage("Passwords do not match.");
    if (form.password.length < 8) return setMessage("Password must be at least 8 characters.");
    setSaving(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, confirm_password: form.confirmPassword });
    } catch (error) {
      const fields = error.fields || {};
      const fieldError = fields.email || fields.password || fields.confirm_password || fields.name;
      setMessage(fieldError ? fieldError[0] : error.message);
    } finally {
      setSaving(false);
    }
  }

  return <AuthShell title="Create Account" subtitle="Sign up to continue shopping" message={message}>
    <form onSubmit={submit}>
      <Field label="Full Name" value={form.name} onChange={(name) => setForm({ ...form, name })} placeholder="Enter your full name" />
      <Field label="Email" type="email" value={form.email} onChange={(email) => setForm({ ...form, email })} placeholder="Enter your email" />
      <Field label="Password" type="password" value={form.password} onChange={(password) => setForm({ ...form, password })} placeholder="Minimum 8 characters" />
      <Field label="Confirm Password" type="password" value={form.confirmPassword} onChange={(confirmPassword) => setForm({ ...form, confirmPassword })} placeholder="Confirm password" />
      <button disabled={saving}>{saving ? "Creating Account..." : "Create Account"}</button>
    </form>
    <p className="signup">Already have an account? <Link to="/login" state={location.state}>Login</Link></p>
  </AuthShell>;
}
