import { apiClient } from '@/lib/api-client';
import type {
  ApiSuccessResponse,
  PaginatedResponse,
  PaginationMeta,
} from '@/types/api';

export interface AuditLogRecord {
  publicId: string;
  action: string;
  module: string;
  resourceType: string;
  resourcePublicId: string | null;
  outcome: 'SUCCESS' | 'FAILURE';
  summary: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
  createdAt: string;
  actor: {
    publicId: string;
    fullName: string;
    email: string | null;
  } | null;
}

export interface QueryAuditLogsParams {
  page?: number;
  limit?: number;
  module?: string;
  action?: string;
  outcome?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
}

export const auditLogsApi = {
  async list(
    params: QueryAuditLogsParams,
  ): Promise<PaginatedResponse<AuditLogRecord>> {
    const res = await apiClient.get<ApiSuccessResponse<AuditLogRecord[]>>(
      '/audit-logs',
      { params },
    );
    return {
      items: res.data.data,
      meta: res.data.meta as PaginationMeta,
    };
  },

  async getById(publicId: string): Promise<AuditLogRecord> {
    const res = await apiClient.get<ApiSuccessResponse<AuditLogRecord>>(
      `/audit-logs/${publicId}`,
    );
    return res.data.data;
  },
};
