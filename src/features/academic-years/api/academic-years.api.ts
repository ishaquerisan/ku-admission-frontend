import { apiClient } from '@/lib/api-client';
import type {
  ApiSuccessResponse,
  PaginatedResponse,
  PaginationMeta,
} from '@/types/api';

export type AcademicYearStatus = 'DRAFT' | 'ACTIVE' | 'CLOSED' | 'ARCHIVED';

export interface AcademicYearItem {
  publicId: string;
  name: string;
  code: string;
  startDate: string;
  endDate: string;
  status: AcademicYearStatus;
  isCurrent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QueryAcademicYearsParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export interface CreateAcademicYearPayload {
  name: string;
  code: string;
  startDate: string;
  endDate: string;
}

export interface UpdateAcademicYearPayload {
  name?: string;
  startDate?: string;
  endDate?: string;
}

export const academicYearsApi = {
  async list(
    params: QueryAcademicYearsParams,
  ): Promise<PaginatedResponse<AcademicYearItem>> {
    const res = await apiClient.get<ApiSuccessResponse<AcademicYearItem[]>>(
      '/academic-years',
      { params },
    );
    return {
      items: res.data.data,
      meta: res.data.meta as PaginationMeta,
    };
  },

  async getById(publicId: string): Promise<AcademicYearItem> {
    const res = await apiClient.get<ApiSuccessResponse<AcademicYearItem>>(
      `/academic-years/${publicId}`,
    );
    return res.data.data;
  },

  async create(payload: CreateAcademicYearPayload): Promise<AcademicYearItem> {
    const res = await apiClient.post<ApiSuccessResponse<AcademicYearItem>>(
      '/academic-years',
      payload,
    );
    return res.data.data;
  },

  async update(
    publicId: string,
    payload: UpdateAcademicYearPayload,
  ): Promise<AcademicYearItem> {
    const res = await apiClient.patch<ApiSuccessResponse<AcademicYearItem>>(
      `/academic-years/${publicId}`,
      payload,
    );
    return res.data.data;
  },

  async activate(publicId: string): Promise<AcademicYearItem> {
    const res = await apiClient.post<ApiSuccessResponse<AcademicYearItem>>(
      `/academic-years/${publicId}/activate`,
    );
    return res.data.data;
  },

  async close(publicId: string): Promise<AcademicYearItem> {
    const res = await apiClient.post<ApiSuccessResponse<AcademicYearItem>>(
      `/academic-years/${publicId}/close`,
    );
    return res.data.data;
  },

  async archive(publicId: string): Promise<AcademicYearItem> {
    const res = await apiClient.post<ApiSuccessResponse<AcademicYearItem>>(
      `/academic-years/${publicId}/archive`,
    );
    return res.data.data;
  },
};
