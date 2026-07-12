import { useState, useEffect, useCallback } from 'react';
import { auth } from '../services/api';
import type { User } from '../services/api';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('gg_token');
    if (!token) { setLoading(false); return; }
    auth.me()
      .then(({ user: u }) => setUser(u))
      .catch(() => localStorage.removeItem('gg_token'))
      .finally(() => setLoading(false));
  }, []);

  // Listen for 401 events dispatched by api.ts
  useEffect(() => {
    const handler = () => setUser(null);
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: u } = await auth.login(email, password);
    localStorage.setItem('gg_token', token);
    setUser(u);
  }, []);

  const register = useCallback(async (email: string, password: string, name?: string) => {
    const { token, user: u } = await auth.register(email, password, name);
    localStorage.setItem('gg_token', token);
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('gg_token');
    setUser(null);
  }, []);

  return { user, loading, login, register, logout };
}
