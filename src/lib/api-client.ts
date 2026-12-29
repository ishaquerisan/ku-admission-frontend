import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiSuccessResponse } from '@/types/api';
import type { AuthSessionResponse } from '@/types/auth';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';

let inMemoryAccessToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;
let activeAdmissionTypePublicId: string | null =
  typeof window !== 'undefined'
    ? sessionStorage.getItem('ku_active_admission_type_id')
    : null;
let activeAdmissionCyclePublicId: string | null =
  typeof window !== 'undefined'
    ? sessionStorage.getItem('ku_active_admission_cycle_id')
    : null;

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function setActiveAdmissionContext(
  typePublicId: string | null,
  cyclePublicId: string | null,
): void {
  activeAdmissionTypePublicId = typePublicId || null;
  activeAdmissionCyclePublicId = cyclePublicId || null;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function registerUnauthorizedHandler(handler: () => void): void {
  onUnauthorizedCallback = handler;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (inMemoryAccessToken && config.headers) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  if (config.headers) {
    if (activeAdmissionTypePublicId) {
      config.headers['X-Admission-Type-Id'] = activeAdmissionTypePublicId;
    } else {
      delete config.headers['X-Admission-Type-Id'];
    }
    if (activeAdmissionCyclePublicId) {
      config.headers['X-Admission-Cycle-Id'] = activeAdmissionCyclePublicId;
    } else {
      delete config.headers['X-Admission-Cycle-Id'];
    }
  }
  return config;
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null = null): void {
  for (const pending of failedQueue) {
    if (error || !token) {
      pending.reject(error);
    } else {
      pending.resolve(token);
    }
  }
  failedQueue = [];
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const url = originalRequest?.url || '';

    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/forgot-password') ||
      url.includes('/auth/reset-password');

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshRes = await axios.post<
          ApiSuccessResponse<AuthSessionResponse>
        >(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true });
        const newToken = refreshRes.data.data.accessToken;
        setAccessToken(newToken);
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        setAccessToken(null);
        onUnauthorizedCallback?.();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);
