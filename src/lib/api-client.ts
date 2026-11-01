import axios from 'axios';
import { API_ENDPOINTS } from '../constants/apiEndpoints';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // Crucial for sending/receiving the HTTP-only refresh token cookie
  headers: {
    'Content-Type': 'application/json',
  },
});

// Variable to track token refresh state
let isRefreshing = false;
let failedQueue: Array<{ resolve: (value?: unknown) => void; reject: (reason?: any) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Request Interceptor: Attach Access Token
apiClient.interceptors.request.use(
  (config) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Let the browser set Content-Type + boundary automatically for FormData
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle 401 and auto-refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If error is 401, not a retry, and NOT the login/refresh endpoint itself
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      originalRequest.url !== API_ENDPOINTS.AUTH.LOGIN &&
      originalRequest.url !== API_ENDPOINTS.AUTH.REFRESH
    ) {
      if (isRefreshing) {
        // Wait for the ongoing refresh to complete
        return new Promise(function (resolve, reject) {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers['Authorization'] = 'Bearer ' + token;
            return apiClient(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Attempt to refresh — use a plain axios call with explicit base URL so
        // this never goes through our own response interceptor (avoids infinite loop).
        // Generous timeout: BE may be cold-starting (Render free tier sleeps after idle).
        const res = await axios.post(`${BASE_URL}${API_ENDPOINTS.AUTH.REFRESH}`, {}, { withCredentials: true, timeout: 35000 });
        
        const newAccessToken = res.data.data.accessToken;

        // Update standalone key (what the request interceptor reads)
        localStorage.setItem('accessToken', newAccessToken);
        apiClient.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
        originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
        
        processQueue(null, newAccessToken);
        return apiClient(originalRequest);
      } catch (refreshError: any) {
        processQueue(refreshError, null);
        // Only force logout when the refresh token is definitively rejected
        // (401/403). Transient failures — network errors, timeouts, 5xx, backend
        // cold-starts — must NOT destroy the session, or the user gets logged out
        // unexpectedly on a momentary blip.
        const status = refreshError?.response?.status;
        if (status === 401 || status === 403) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('auth-store');
          sessionStorage.setItem('session_expired', '1');
          window.location.replace('/login');
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);