import axios from 'axios';

const PROD_API_URL = 'https://campus-hire-ai-c52b.vercel.app/api';
const configuredUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
const baseURL = configuredUrl
  ? configuredUrl.endsWith('/api')
    ? configuredUrl
    : `${configuredUrl}/api`
  : import.meta.env.PROD
  ? PROD_API_URL
  : 'http://localhost:5000/api';

let unauthorizedCallback = null;

/**
 * Registers a callback invoked whenever the backend responds with HTTP 401.
 */
export const registerUnauthorizedHandler = (handler) => {
  unauthorizedCallback = typeof handler === 'function' ? handler : null;
  return () => {
    if (unauthorizedCallback === handler) {
      unauthorizedCallback = null;
    }
  };
};

/**
 * Normalizes Axios errors into a consistent Error instance while preserving status and payload.
 */
const normalizeApiError = (error) => {
  const status = error.response?.status ?? null;
  const data = error.response?.data ?? null;
  const message =
    data?.message ||
    data?.error ||
    (error.code === 'ERR_NETWORK'
      ? 'Unable to reach the CampusHire API server. Ensure the backend is running.'
      : error.message) ||
    'An unexpected error occurred.';

  const normalized = new Error(message);
  normalized.status = status;
  normalized.data = data;
  normalized.isNetworkError = error.code === 'ERR_NETWORK';
  return normalized;
};

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 10000,
});

api.interceptors.request.use(
  (config) => {
    config.headers = config.headers || {};
    config.headers['X-Requested-With'] = 'XMLHttpRequest';
    return config;
  },
  (error) => Promise.reject(normalizeApiError(error))
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && unauthorizedCallback) {
      unauthorizedCallback();
    }
    return Promise.reject(normalizeApiError(error));
  }
);

export default api;
