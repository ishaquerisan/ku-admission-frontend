import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';

export interface SystemSettingItem {
  key: string;
  value: string;
  parsedValue: unknown;
  valueType: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON';
  description: string | null;
  isPublic: boolean;
  superAdminOnly: boolean;
  updatedAt: string;
}

export const systemSettingsApi = {
  async getPublic(): Promise<Record<string, unknown>> {
    const res = await apiClient.get<ApiSuccessResponse<Record<string, unknown>>>(
      '/system-settings/public',
    );
    return res.data.data;
  },

  async list(): Promise<SystemSettingItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<SystemSettingItem[]>>(
      '/system-settings',
    );
    return res.data.data;
  },

  async updateMany(
    settings: Array<{ key: string; value: string }>,
  ): Promise<SystemSettingItem[]> {
    const res = await apiClient.patch<ApiSuccessResponse<SystemSettingItem[]>>(
      '/system-settings',
      { settings },
    );
    return res.data.data;
  },
};
