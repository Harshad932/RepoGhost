import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserResponse, AuthContextType } from '../types/auth';
import { API_ENDPOINTS } from '../config/api';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const getCookie = (name: string): string | null => {
  const prefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
};

const fetchCsrfToken = async (): Promise<string | null> => {
  let token = getCookie('XSRF-TOKEN');
  if (token) {
    return token;
  }

  try {
    await fetch(API_ENDPOINTS.CSRF, {
      method: 'GET',
      credentials: 'include',
    });
    token = getCookie('XSRF-TOKEN');
  } catch {
    return null;
  }

  return token;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const checkAuth = useCallback(async (): Promise<boolean> => {
    try {
      const response = await fetch(API_ENDPOINTS.ME, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        credentials: 'include',
      });

      if (response.ok) {
        const userData: UserResponse = await response.json();
        setUser(userData);
        setError(null);
        return true;
      }

      setUser(null);
      if (response.status === 401) {
        setError(null);
      } else {
        setError('Unable to verify your session right now. Please try again.');
      }
      return false;
    } catch {
      setUser(null);
      setError('Unable to reach the server. Please check your connection and try again.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  const login = useCallback(() => {
    window.location.href = API_ENDPOINTS.LOGIN_URL;
  }, []);

  const logout = useCallback(async () => {
    try {
      const csrfToken = await fetchCsrfToken();
      const headers: Record<string, string> = {};
      if (csrfToken) {
        headers['X-XSRF-TOKEN'] = csrfToken;
      }

      const response = await fetch(API_ENDPOINTS.LOGOUT, {
        method: 'POST',
        headers,
        credentials: 'include',
      });

      if (response.ok || response.status === 401) {
        setUser(null);
        setError(null);
        navigate('/', { replace: true });
      } else {
        setError('Sign out failed. Please refresh and try again.');
        console.error('Logout failed with status:', response.status);
      }
    } catch (err) {
      setError('Sign out failed due to a network error. Please try again.');
      console.error('Logout error:', err);
    }
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ user, loading, error, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
