import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';
import type { AuthSessionResponse, AuthUser } from '@/types/auth';

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface ForgotPasswordPayload {
  identifier: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export const authApi = {
  async login(payload: LoginPayload): Promise<AuthSessionResponse> {
    const res = await apiClient.post<ApiSuccessResponse<AuthSessionResponse>>(
      '/auth/login',
      payload,
    );
    return res.data.data;
  },

  async refresh(): Promise<AuthSessionResponse> {
    const res = await apiClient.post<ApiSuccessResponse<AuthSessionResponse>>(
      '/auth/refresh',
    );
    return res.data.data;
  },

  async me(): Promise<AuthUser> {
    const res = await apiClient.get<ApiSuccessResponse<AuthUser>>('/auth/me');
    return res.data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  async logoutAll(): Promise<void> {
    await apiClient.post('/auth/logout-all');
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<{ message: string }> {
    const res = await apiClient.post<ApiSuccessResponse<{ message: string }>>(
      '/auth/forgot-password',
      payload,
    );
    return res.data.data;
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<void> {
    await apiClient.post('/auth/reset-password', payload);
  },

  async changePassword(payload: ChangePasswordPayload): Promise<void> {
    await apiClient.patch('/auth/change-password', payload);
  },
};
