const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export const API_BASE_URL = rawBaseUrl.trim().replace(/\/+$/, '');

export const API_ENDPOINTS = {
  LOGIN_URL: `${API_BASE_URL}/oauth2/authorization/github`,
  CSRF: `${API_BASE_URL}/api/auth/csrf`,
  ME: `${API_BASE_URL}/api/auth/me`,
  LOGOUT: `${API_BASE_URL}/api/auth/logout`,
};
