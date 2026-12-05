import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem('senseapp_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const token = localStorage.getItem('senseapp_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        const u = res.data.user;
        const formatted: AuthUser = {
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          phone: u.phone,
          trainerId: u.trainerProfile?.id ?? null,
        };
        setUser(formatted);
        localStorage.setItem('senseapp_user', JSON.stringify(formatted));
      })
      .catch(() => {
        localStorage.removeItem('senseapp_token');
        localStorage.removeItem('senseapp_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('senseapp_token', res.data.token);
    localStorage.setItem('senseapp_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user as AuthUser;
  };

  const logout = () => {
    localStorage.removeItem('senseapp_token');
    localStorage.removeItem('senseapp_user');
    setUser(null);
    window.location.href = '/login';
  };

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
