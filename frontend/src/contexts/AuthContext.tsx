import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../services/api';

export interface User {
  id: string;
  name: string;
  mobile: string;
  role: 'merchant' | 'admin';
  preferredLanguage: 'hi' | 'en' | 'mr';
  merchantId?: string;
  isDemo: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginDemo: (role?: 'merchant' | 'admin', mobile?: string) => Promise<User>;
  registerDemo: (payload: {
    name: string;
    mobile: string;
    businessName: string;
    businessType: string;
    location: string;
    preferredLanguage: string;
  }) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('bolega_user');
    const token = localStorage.getItem('bolega_token');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const loginDemo = async (role: 'merchant' | 'admin' = 'merchant', mobile?: string): Promise<User> => {
    const res = await apiFetch<{ token: string; user: User }>('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role, mobile }),
    });
    localStorage.setItem('bolega_token', res.token);
    localStorage.setItem('bolega_user', JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  };

  const registerDemo = async (payload: {
    name: string;
    mobile: string;
    businessName: string;
    businessType: string;
    location: string;
    preferredLanguage: string;
  }): Promise<User> => {
    const res = await apiFetch<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    localStorage.setItem('bolega_token', res.token);
    localStorage.setItem('bolega_user', JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem('bolega_token');
    localStorage.removeItem('bolega_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginDemo, registerDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
