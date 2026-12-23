import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL } from '../lib/constants';
import { getActiveInstitutionSlug } from '../lib/tenant';
import { useAuthStore } from '../store/auth.store';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

let isHandlingSessionExpired = false;

export function handleSessionExpired(notifyUser = true) {
  const publicPaths = ['/', '/login', '/register', '/signup', '/forgot-password', '/reset-password', '/register-institution', '/get-started'];
  const isOnPublicPage = publicPaths.includes(window.location.pathname);

  if (!isHandlingSessionExpired) {
    isHandlingSessionExpired = true;

    useAuthStore.getState().clearAuth();

    if (notifyUser && !isOnPublicPage) {
      toast.error('Your session has expired. Please sign in again to continue.', {
        id: 'session-expired',
        duration: 5000,
      });
    }

    if (!isOnPublicPage) {
      window.location.href = '/login?reason=expired';
    }

    setTimeout(() => {
      isHandlingSessionExpired = false;
    }, 3000);
  }
}

api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const slug = getActiveInstitutionSlug();
    if (slug) {
      config.headers['X-Institution-Slug'] = slug;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthRoute =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/signup') ||
      originalRequest?.url?.includes('/auth/register') ||
      originalRequest?.url?.includes('/auth/forgot-password') ||
      originalRequest?.url?.includes('/auth/reset-password') ||
      originalRequest?.url?.includes('/auth/refresh') ||
      originalRequest?.url?.includes('/institutions/register') ||
      originalRequest?.url?.includes('/institutions/current') ||
      originalRequest?.url?.includes('/institutions/plans');

    if (error.response?.status === 401 && !isAuthRoute) {
      if (!originalRequest._retry) {
        originalRequest._retry = true;
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true });
          const newAccessToken = res.data?.accessToken;
          if (newAccessToken) {
            useAuthStore.getState().setAccessToken(newAccessToken);
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            return api(originalRequest);
          } else {
            handleSessionExpired();
          }
        } catch (refreshErr) {
          handleSessionExpired();
          return Promise.reject(refreshErr);
        }
      } else {
        handleSessionExpired();
      }
    }
    return Promise.reject(error);
  }
);
