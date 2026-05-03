import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export interface AuthUser {
  id: string;
  email: string;
  full_name?: string;
  role: "user" | "admin";
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  workspaceId: string | null;
  setWorkspaceId: (id: string) => void;
  login: (user: AuthUser, token: string) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("auth_token"));
  const [workspaceId, setWorkspaceIdState] = useState<string | null>(() => localStorage.getItem("workspace_id"));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("auth_token");
    if (!stored) { setIsLoading(false); return; }
    fetch("/api/auth/me", { headers: { Authorization: `Bearer ${stored}` } })
      .then(r => r.ok ? r.json() : null)
      .then(u => { if (u) setUser(u); else { localStorage.removeItem("auth_token"); setToken(null); } })
      .catch(() => { localStorage.removeItem("auth_token"); setToken(null); })
      .finally(() => setIsLoading(false));
  }, []);

  function login(u: AuthUser, t: string) {
    setUser(u); setToken(t);
    localStorage.setItem("auth_token", t);
  }

  function logout() {
    setUser(null); setToken(null); setWorkspaceIdState(null);
    localStorage.removeItem("auth_token");
    localStorage.removeItem("workspace_id");
  }

  function setWorkspaceId(id: string) {
    setWorkspaceIdState(id);
    localStorage.setItem("workspace_id", id);
  }

  return (
    <AuthContext.Provider value={{ user, token, workspaceId, setWorkspaceId, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
