import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';
import type { AuditLogRecord } from '@/features/audit-logs/api/audit-logs.api';

export interface DashboardSummary {
  totalUsers: number;
  activeUsers: number;
  configuredRoles: number;
  totalAcademicYears: number;
  currentAcademicYear: {
    publicId: string;
    name: string;
    code: string;
    startDate: string;
    endDate: string;
    status: string;
  } | null;
}

export interface HealthStatus {
  status: 'ok' | 'degraded';
  database: 'up' | 'down';
  timestamp: string;
}

export const dashboardApi = {
  async getSummary(): Promise<DashboardSummary> {
    const res = await apiClient.get<ApiSuccessResponse<DashboardSummary>>(
      '/dashboard/summary',
    );
    return res.data.data;
  },

  async getRecentActivity(limit = 8): Promise<AuditLogRecord[]> {
    const res = await apiClient.get<ApiSuccessResponse<AuditLogRecord[]>>(
      '/dashboard/recent-activity',
      { params: { limit } },
    );
    return res.data.data;
  },

  async getHealth(): Promise<HealthStatus> {
    const res = await apiClient.get<ApiSuccessResponse<HealthStatus>>('/health');
    return res.data.data;
  },
};
