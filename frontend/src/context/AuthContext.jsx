import { createContext, useContext, useState } from "react";

const TOKEN_KEY = "medislot_token";
const USER_KEY = "medislot_user";

const AuthContext = createContext(null);

// Read persisted user JSON safely from localStorage on initial mount.
function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [user, setUser] = useState(() => readStoredUser());

  const role = user?.role || null;

  // Save token and user info to both React state and localStorage.
  const login = (data) => {
    const nextToken = data?.token || null;
    const nextUser = data?.user || null;

    if (nextToken) {
      localStorage.setItem(TOKEN_KEY, nextToken);
    }
    if (nextUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    }

    setToken(nextToken);
    setUser(nextUser);
  };

  // Clear credentials on logout or 401 expiration.
  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
