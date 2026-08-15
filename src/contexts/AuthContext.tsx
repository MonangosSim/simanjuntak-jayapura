import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { Anggota } from '@/types';

interface AuthContextType {
  user: Anggota | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<{ error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const SESSION_KEY = 'psssi_session';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Anggota | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(SESSION_KEY);
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem(SESSION_KEY);
      }
    }
    setLoading(false);
  }, []);

  const login = async (username: string, password: string): Promise<{ error?: string }> => {
    const { data, error } = await supabase.rpc('verify_login', {
      p_username: username,
      p_password: password,
    });

    if (error) return { error: 'Terjadi kesalahan sistem.' };
    if (!data || data.length === 0) return { error: 'Username atau password salah.' };

    const userData = data[0] as Anggota;
    setUser(userData);
    localStorage.setItem(SESSION_KEY, JSON.stringify(userData));
    return {};
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(SESSION_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
