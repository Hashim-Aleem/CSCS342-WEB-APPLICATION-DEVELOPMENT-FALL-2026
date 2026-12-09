import { useState } from "react";
import { useAuthUser } from "../context/AuthContext";

const EMPTY_FORM = { current_password: "", new_password: "", confirm_password: "" };

export default function ChangePassword() {
  const { changePassword } = useAuthUser();
  const [form, setForm] = useState(EMPTY_FORM);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!form.current_password) return setError("Enter your current password.");
    if (form.new_password.length < 8) return setError("The new password needs at least 8 characters.");
    if (form.new_password !== form.confirm_password) return setError("The new passwords do not match.");

    setSaving(true);
    try {
      await changePassword(form);
      setForm(EMPTY_FORM);
      setMessage("Password changed.");
    } catch (problem) {
      const fields = problem.fields || {};
      const fieldError = fields.current_password || fields.new_password || fields.confirm_password;
      setError(fieldError ? fieldError[0] : problem.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="account-panel change-password">
      <div className="panel-header">
        <div>
          <p className="dashboard-eyebrow">Security</p>
          <h2>Change <em>password</em></h2>
        </div>
      </div>
      <form onSubmit={submit} noValidate>
        <div className="form-grid profile-form-grid">
          <label className="profile-field"><span>Current password</span><i className="fa-solid fa-lock" aria-hidden="true" /><input type="password" name="current_password" autoComplete="current-password" value={form.current_password} onChange={handleChange} /></label>
          <label className="profile-field"><span>New password</span><i className="fa-solid fa-key" aria-hidden="true" /><input type="password" name="new_password" autoComplete="new-password" value={form.new_password} onChange={handleChange} /></label>
          <label className="profile-field"><span>Confirm new password</span><i className="fa-solid fa-key" aria-hidden="true" /><input type="password" name="confirm_password" autoComplete="new-password" value={form.confirm_password} onChange={handleChange} /></label>
        </div>
        {error && <p className="catalog-notice" role="alert">{error}</p>}
        {message && <p className="catalog-notice" role="status">{message}</p>}
        <button type="submit" className="dark-button" disabled={saving}>Change password</button>
      </form>
    </section>
  );
}
