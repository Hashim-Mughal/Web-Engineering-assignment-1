import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setCsrfToken, setLoggedOutHandler } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Remembers who is logged in. The session itself is an HttpOnly cookie that JavaScript cannot read.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');

  const apply = (data) => {
    setCsrfToken(data?.csrfToken ?? '');
    setUser(data?.user ?? null);
  };

  const checkSession = useCallback(async () => {
    setChecking(true);
    setError('');
    try {
      apply(await api('GET', '/auth/me'));
    } catch (err) {
      apply(null);
      if (err.status !== 401) setError(err.message);   // 401 only means "not logged in"
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    setLoggedOutHandler(() => apply(null));
    checkSession();
  }, [checkSession]);

  async function login(username, password) {
    apply(await api('POST', '/auth/login', { username, password }));
  }

  async function logout() {
    try {
      await api('POST', '/auth/logout');
    } catch (err) {
      if (err.status !== 401) throw err;               // already logged out is fine
    }
    apply(null);
  }

  return (
    <AuthContext.Provider value={{ user, checking, error, checkSession, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
