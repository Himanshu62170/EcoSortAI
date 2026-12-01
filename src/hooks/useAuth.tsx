import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  claimAdminAccount,
  fetchAdminStatus,
  fetchCurrentUser,
  loginUser,
  registerUser,
  setAuthToken,
} from '../services/api.ts';
import type { AdminStatus, User } from '../types/index.ts';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  adminStatus: AdminStatus;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  claimAdmin: (name: string, email: string, password: string, passcode?: string) => Promise<void>;
  logout: () => void;
  refreshAdminStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>({
    hasAdmin: true,
    passcodeConfigured: false,
  });

  const refreshAdminStatus = useCallback(async () => {
    try {
      const status = await fetchAdminStatus();
      setAdminStatus(status);
    } catch {
      // Non-blocking status check
    }
  }, []);

  useEffect(() => {
    refreshAdminStatus();
  }, [refreshAdminStatus]);
    useEffect(() => {
    const restoreSession = async () => {
      const savedToken = localStorage.getItem('ecosortai_auth_token');

      if (!savedToken) return;

      try {
        const currentUser = await fetchCurrentUser();

        setToken(savedToken);
        setUser(currentUser);
      } catch {
        setAuthToken(null);
        setToken(null);
        setUser(null);
      }
    };

    void restoreSession();
  }, []);

  const applySession = useCallback((nextToken: string, nextUser: User) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await loginUser({ email, password });
      applySession(res.access_token, res.user);
    },
    [applySession]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await registerUser({ name, email, password });
      applySession(res.access_token, res.user);
    },
    [applySession]
  );

  const claimAdmin = useCallback(
    async (name: string, email: string, password: string, passcode?: string) => {
      const res = await claimAdminAccount({ name, email, password, passcode });
      applySession(res.access_token, res.user);
      await refreshAdminStatus();
    },
    [applySession, refreshAdminStatus]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        adminStatus,
        login,
        register,
        claimAdmin,
        logout,
        refreshAdminStatus,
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
