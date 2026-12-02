import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

let csrfTokenCache = null;
let csrfFetchPromise = null;
let onUnauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorizedHandler = fn;
}

export function clearCsrfCache() {
  csrfTokenCache = null;
}

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

async function ensureCsrfToken(forceRefresh = false) {
  if (csrfTokenCache && !forceRefresh) {
    return csrfTokenCache;
  }

  if (!csrfFetchPromise || forceRefresh) {
    csrfFetchPromise = axios
      .get(`${BASE_URL}/api/auth/csrf-token`, { withCredentials: true })
      .then((res) => {
        csrfTokenCache = res.data?.data?.csrfToken || null;
        return csrfTokenCache;
      })
      .finally(() => {
        csrfFetchPromise = null;
      });
  }

  return csrfFetchPromise;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (MUTATING_METHODS.has(method)) {
    const token = await ensureCsrfToken();
    if (token) {
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || '';

    if (
      status === 403 &&
      !originalRequest?._csrfRetried &&
      String(error.response?.data?.message || '').toLowerCase().includes('csrf')
    ) {
      originalRequest._csrfRetried = true;
      const freshToken = await ensureCsrfToken(true);
      if (freshToken) {
        originalRequest.headers['X-CSRF-Token'] = freshToken;
        return api(originalRequest);
      }
    }

    const isAuthProbeOrCreds =
      url.includes('/api/auth/session') ||
      url.includes('/api/auth/me') ||
      url.includes('/api/auth/login') ||
      url.includes('/api/auth/register');

    if (status === 401 && !isAuthProbeOrCreds && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export default api;
