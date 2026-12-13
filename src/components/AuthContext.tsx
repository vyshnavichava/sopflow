import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, setStoredToken } from '../api';
import type { WorkspaceInfo } from '../types';

interface AuthContextValue {
  workspace: WorkspaceInfo | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const DEMO_EMAIL = 'demo@sopflow.app';
export const DEMO_PASSWORD = 'sopflow-demo-2026';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [workspace, setWorkspace] = useState<WorkspaceInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    try {
      const { workspace: ws } = await api.me();
      setWorkspace(ws);
    } catch {
      setWorkspace(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshMe();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.login(email, password);
    setStoredToken(res.token);
    setWorkspace(res.workspace);
  };

  const loginDemo = async () => {
    await login(DEMO_EMAIL, DEMO_PASSWORD);
  };

  const logout = async () => {
    await api.logout().catch(() => {});
    setStoredToken(null);
    setWorkspace(null);
  };

  return (
    <AuthContext.Provider value={{ workspace, loading, login, loginDemo, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
