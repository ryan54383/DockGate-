import { createContext, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const res = await api.login({ email, password });
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }

  async function googleLogin(credential) {
    const res = await api.googleLogin(credential);
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }

  async function completeGoogle(payload) {
    const res = await api.completeGoogle(payload);
    if (res.token) setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }

  async function verifySupplier(payload) {
    const res = await api.verifySupplier(payload);
    setUser(res.user);
    return res.user;
  }

  async function register(payload) {
    const res = await api.register(payload);
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }

  async function updateProfile(payload) {
    const res = await api.updateProfile(payload);
    setUser(res.user);
    return res.user;
  }

  async function changePassword(payload) {
    return api.changePassword(payload);
  }

  function logout() {
    setStoredToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        googleLogin,
        completeGoogle,
        verifySupplier,
        register,
        updateProfile,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
