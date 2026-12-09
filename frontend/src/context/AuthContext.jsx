import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest, getToken, removeToken, saveToken } from "../services/api";

// Shares the logged-in user with every page. Replaces Firebase Authentication.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);

  // When the website opens, check if the visitor is already logged in.
  useEffect(function () {
    async function loadAccount() {
      if (getToken()) {
        try {
          setAccount(await apiRequest("/auth/profile/"));
        } catch (error) {
          setAccount(null);
        }
      }
      setLoading(false);
    }

    function handleExpired() {
      setAccount(null);
    }

    loadAccount();
    window.addEventListener("login-expired", handleExpired);
    return function () {
      window.removeEventListener("login-expired", handleExpired);
    };
  }, []);

  async function login(email, password) {
    const data = await apiRequest("/auth/login/", "POST", { email: email, password: password });
    saveToken(data.token);
    setAccount(data.user);
  }

  async function register(form) {
    const data = await apiRequest("/auth/register/", "POST", form);
    saveToken(data.token);
    setAccount(data.user);
  }

  async function logout() {
    try {
      await apiRequest("/auth/logout/", "POST");
    } catch (error) {
      // Even if the server cannot be reached, log out in this browser.
    }
    removeToken();
    setAccount(null);
  }

  async function saveProfile(form) {
    setAccount(await apiRequest("/auth/profile/", "PATCH", form));
  }

  async function changePassword(form) {
    const data = await apiRequest("/auth/change-password/", "POST", form);
    // Django makes a new token, so save it to stay logged in.
    saveToken(data.token);
  }

  // The FYP pages expect "user" (who is logged in) and "profile" (their details).
  let user = null;
  let profile = null;
  if (account) {
    let role = "customer";
    if (account.is_admin) {
      role = "admin";
    }
    user = { id: account.id, email: account.email };
    profile = { name: account.name, phone: account.phone, city: account.city, address: account.address, role: role };
  }

  const value = { loading, user, profile, login, register, logout, saveProfile, changePassword };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthUser() {
  return useContext(AuthContext);
}
