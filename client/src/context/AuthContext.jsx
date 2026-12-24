import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import api, { registerUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const refreshSession = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/auth/me');
      setUser(response.data?.user || null);
      return response.data?.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const response = await api.get('/auth/me');
      setUser(response.data?.user || null);
      return response.data?.user || null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    const unregister = registerUnauthorizedHandler(() => {
      setUser(null);
    });
    return unregister;
  }, []);

  const loginWithEmail = useCallback(async ({ email, password, portal }) => {
    setSubmitting(true);
    try {
      const response = await api.post('/auth/login', {
        email: email.trim(),
        password,
        ...(portal ? { portal } : {}),
      });
      const signedInUser = response.data?.user || null;
      setUser(signedInUser);
      return signedInUser;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const registerAccount = useCallback(
    async ({ name, email, password, role = 'student', adminInviteCode }) => {
      setSubmitting(true);
      try {
        const response = await api.post('/auth/register', {
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          ...(role === 'admin' && adminInviteCode
            ? { adminInviteCode: adminInviteCode.trim() }
            : {}),
        });
        const createdUser = response.data?.user || null;
        setUser(createdUser);
        return createdUser;
      } finally {
        setSubmitting(false);
      }
    },
    []
  );

  const loginWithGoogle = useCallback(() => {
    const baseUrl = (api.defaults.baseURL || 'http://localhost:5000/api').replace(
      /\/+$/,
      ''
    );
    window.location.assign(`${baseUrl}/auth/google`);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      submitting,
      refreshSession,
      refreshUser,
      loginWithEmail,
      registerAccount,
      loginWithGoogle,
      logout,
    }),
    [
      user,
      loading,
      submitting,
      refreshSession,
      refreshUser,
      loginWithEmail,
      registerAccount,
      loginWithGoogle,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
