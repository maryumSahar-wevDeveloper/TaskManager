import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { api } from "../services/api";
import { User } from "../types";

interface AuthValue {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);
type AuthResponse = { token: string; user: User };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const clearSession = () => {
      localStorage.removeItem("taskflow-token");
      setUser(null);
    };
    window.addEventListener("taskflow:unauthorized", clearSession);
    return () => window.removeEventListener("taskflow:unauthorized", clearSession);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("taskflow-token")) {
      setLoading(false);
      return;
    }
    api<{ user: User }>("/auth/me").then((response) => setUser(response.user)).catch(() => {
      localStorage.removeItem("taskflow-token");
    }).finally(() => setLoading(false));
  }, []);

  async function accept(response: AuthResponse) {
    localStorage.setItem("taskflow-token", response.token);
    setUser(response.user);
  }
  async function signIn(email: string, password: string) {
    await accept(await api<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }));
  }
  async function signUp(name: string, email: string, password: string) {
    await accept(await api<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) }));
  }
  async function signOut() {
    await api<void>("/auth/logout", { method: "POST" });
    localStorage.removeItem("taskflow-token");
    setUser(null);
  }

  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
