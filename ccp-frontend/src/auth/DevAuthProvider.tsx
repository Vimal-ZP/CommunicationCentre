import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { User } from '@/types';

const STORAGE_KEY = 'ccp_dev_auth';

interface DevAuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (name: string, email: string, role: string) => void;
  logout: () => void;
}

const DevAuthContext = createContext<DevAuthContextType>({
  user: null,
  isAuthenticated: false,
  login: () => {},
  logout: () => {},
});

export function DevAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [user]);

  const login = useCallback((name: string, email: string, role: string) => {
    const devUser: User = {
      id: 'dev-user-001',
      name,
      email,
      roles: [role],
      tenantId: '000000000000000000000001',
    };
    setUser(devUser);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  return (
    <DevAuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout }}>
      {children}
    </DevAuthContext.Provider>
  );
}

export function useDevAuth() {
  return useContext(DevAuthContext);
}
