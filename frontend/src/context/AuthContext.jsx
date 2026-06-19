import React, { createContext, useState, useCallback, useEffect } from 'react';
import PropTypes from 'prop-types';
import api from '../services/api';

export const AuthContext = createContext(null);

/**
 * Decode a JWT payload without verifying the signature.
 * Returns null if the token is malformed.
 * @param {string} token
 * @returns {object|null}
 */
function decodeTokenPayload(token) {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

/**
 * Check whether a JWT token is expired.
 * @param {string} token
 * @returns {boolean}
 */
function isTokenExpired(token) {
  const payload = decodeTokenPayload(token);
  if (!payload || !payload.exp) return true;
  return Date.now() >= payload.exp * 1000;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('authToken'));
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const stored = localStorage.getItem('authToken');
    return !!stored && !isTokenExpired(stored);
  });

  useEffect(() => {
    if (token && !isTokenExpired(token)) {
      setIsAuthenticated(true);
      const payload = decodeTokenPayload(token);
      if (payload) {
        setUser({ email: payload.sub || payload.email || null });
      }
    } else if (token) {
      localStorage.removeItem('authToken');
      setToken(null);
      setUser(null);
      setIsAuthenticated(false);
    }
  }, [token]);

  const login = useCallback(async (email, password) => {
    const params = new URLSearchParams();
    params.append('username', email);
    params.append('password', password);

    const response = await api.post('/api/v1/auth/login', params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    const accessToken = response.data.access_token;
    localStorage.setItem('authToken', accessToken);
    setToken(accessToken);

    const payload = decodeTokenPayload(accessToken);
    setUser({ email: payload?.sub || payload?.email || email });
    setIsAuthenticated(true);

    return response.data;
  }, []);

  const register = useCallback(async (email, password) => {
    const response = await api.post('/api/v1/auth/register', {
      email,
      password,
    });

    const accessToken = response.data.access_token;
    localStorage.setItem('authToken', accessToken);
    setToken(accessToken);

    const payload = decodeTokenPayload(accessToken);
    setUser({ email: payload?.sub || payload?.email || email });
    setIsAuthenticated(true);

    return response.data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('authToken');
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const value = React.useMemo(
    () => ({ user, token, isAuthenticated, login, register, logout }),
    [user, token, isAuthenticated, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
