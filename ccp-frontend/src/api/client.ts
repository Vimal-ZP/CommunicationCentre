import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { isDevMode } from '@/auth/authMode';

const apiClient = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    if (isDevMode) {
      const stored = localStorage.getItem('ccp_dev_auth');
      if (stored) {
        const user = JSON.parse(stored);
        const payload = btoa(JSON.stringify({ sub: user.id, email: user.email, name: user.name, roles: user.roles, tenantId: user.tenantId }));
        config.headers.Authorization = `Bearer dev.${payload}.local`;
      }
      return config;
    }

    try {
      const { PublicClientApplication } = await import('@azure/msal-browser');
      const { msalConfig, loginRequest } = await import('@/config/msal');
      const msalInstance = new PublicClientApplication(msalConfig);
      await msalInstance.initialize();
      const accounts = msalInstance.getAllAccounts();
      if (accounts.length > 0) {
        const response = await msalInstance.acquireTokenSilent({
          ...loginRequest,
          account: accounts[0],
        });
        config.headers.Authorization = `Bearer ${response.accessToken}`;
      }
    } catch {
      // Token acquisition failed
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; error?: string }>) => {
    if (error.response?.status === 401 && !isDevMode) {
      window.location.href = '/login';
    }
    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(message));
  },
);

export default apiClient;
