import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

const USER_KEY = "meetai_user";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem(USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const login = (email, password) => {
    // In a real app this would hit the API; here we trust any credentials
    // and just store the user profile locally.
    const stored = (() => {
      try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
    })();

    // If we have a registered user with that email, use their name
    const name = stored?.email === email ? stored.name : email.split("@")[0];
    const profile = { name, email };
    localStorage.setItem(USER_KEY, JSON.stringify(profile));
    setUser(profile);
  };

  const register = (name, email) => {
    const profile = { name, email };
    localStorage.setItem(USER_KEY, JSON.stringify(profile));
    setUser(profile);
  };

  const logout = () => {
    localStorage.removeItem(USER_KEY);
    setUser(null);
  };

  const updateProfile = (updates) => {
    const next = { ...user, ...updates };
    localStorage.setItem(USER_KEY, JSON.stringify(next));
    setUser(next);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateProfile, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
