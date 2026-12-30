import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'

  // The session cookie is invisible to JavaScript, so ask the server who is logged in.
  const checkSession = useCallback(async () => {
    setStatus('loading');
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
      setStatus('ready');
    } catch (error) {
      setStatus(error.status === 401 ? 'ready' : 'error');
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    checkSession();
  }, [checkSession]);

  const value = useMemo(
    () => ({
      user,
      status,
      retry: checkSession,
      login: async (values) => setUser((await api.post('/auth/login', values)).user),
      register: async (values) => setUser((await api.post('/auth/register', values)).user),
      logout: async () => {
        await api.post('/auth/logout');
        setUser(null);
      },
    }),
    [user, status, checkSession],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export const useAuth = () => use(AuthContext);
