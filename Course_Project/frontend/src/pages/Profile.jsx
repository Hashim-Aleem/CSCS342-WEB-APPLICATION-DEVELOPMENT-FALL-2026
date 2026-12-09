import { useEffect, useState } from "react";
import AccountLayout from "../components/AccountLayout";
import ChangePassword from "../components/ChangePassword";
import { useAuthUser } from "../context/AuthContext";

export default function Profile() {
  const { user, profile, saveProfile } = useAuthUser();
  const [form, setForm] = useState({ name: "", email: "", phone: "", city: "", address: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) setForm({ name: profile?.name || "", email: user.email || "", phone: profile?.phone || "", city: profile?.city || "", address: profile?.address || "" });
  }, [user?.id]);

  async function save(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    const phone = form.phone.trim();
    if (!form.name.trim()) return setError("Enter your name.");
    if (phone && !/^03\d{9}$/.test(phone)) return setError("Enter an 11-digit Pakistani mobile number starting with 03.");
    try {
      await saveProfile({ name: form.name.trim(), phone, city: form.city.trim(), address: form.address.trim() });
      setMessage("Profile updated successfully.");
    } catch (problem) {
      setError(problem.message);
    }
  }

  function resetForm() {
    setForm({ name: profile?.name || "", email: user?.email || "", phone: profile?.phone || "", city: profile?.city || "", address: profile?.address || "" });
    setMessage("");
  }

  return (
    <AccountLayout active="profile">
      <section className="profile-content account-panel">
        <div className="panel-header">
          <div>
            <p className="dashboard-eyebrow">Details</p>
            <h2>Profile <em>information</em></h2>
          </div>
        </div>
        <form id="profileForm" onSubmit={save} noValidate>
          <div className="profile-form-section">
            <p><i className="fa-solid fa-diamond" aria-hidden="true" />Personal</p>
            <div className="form-grid profile-form-grid">
              <label className="profile-field" htmlFor="profile-name"><span>Full name</span><i className="fa-regular fa-user" aria-hidden="true" /><input id="profile-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
              <label className="profile-field" htmlFor="profile-email"><span>Email</span><i className="fa-solid fa-lock" aria-hidden="true" /><input id="profile-email" type="email" value={form.email} readOnly aria-describedby="profile-email-note" required /></label>
              <label className="profile-field" htmlFor="profile-phone"><span>Phone number</span><i className="fa-solid fa-phone" aria-hidden="true" /><input id="profile-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
            </div>
            <small id="profile-email-note" className="profile-field-note">Email can't be changed</small>
          </div>

          <div className="profile-form-section">
            <p><i className="fa-solid fa-diamond" aria-hidden="true" />Delivery</p>
            <div className="form-grid profile-form-grid profile-delivery-grid">
              <label className="profile-field" htmlFor="profile-city"><span>City</span><i className="fa-solid fa-location-dot" aria-hidden="true" /><input id="profile-city" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></label>
              <label className="profile-field profile-address-field" htmlFor="profile-address"><span>Address</span><i className="fa-solid fa-house" aria-hidden="true" /><textarea id="profile-address" value={form.address} rows="5" onChange={(event) => setForm({ ...form, address: event.target.value })} /></label>
            </div>
          </div>
          <footer className="profile-form-footer"><span><i className="fa-solid fa-lock" aria-hidden="true" />Your details are kept private</span><div><button type="button" className="profile-cancel" onClick={resetForm}>Cancel</button><button type="submit">Save changes</button></div></footer>
        </form>
        {error && <p className="catalog-notice" role="alert">{error}</p>}
        {message && <div id="profileMessage" role="status"><i className="fa-solid fa-check" aria-hidden="true" />{message}</div>}
      </section>
      <ChangePassword />
    </AccountLayout>
  );
}
