import { apiClient } from '@/lib/api-client';
import type {
  ApiSuccessResponse,
  PaginatedResponse,
  PaginationMeta,
} from '@/types/api';
import type { RoleSummary, UserStatus } from '@/types/auth';

export interface UserListItem {
  publicId: string;
  fullName: string;
  email: string | null;
  mobile: string | null;
  status: UserStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  roles: RoleSummary[];
  permissions?: string[];
  rolePermissions?: string[];
  hasCustomPermissions?: boolean;
  permissionCount?: number;
}

export interface UserDetail extends UserListItem {
  emailVerifiedAt: string | null;
  mobileVerifiedAt: string | null;
  passwordChangedAt: string | null;
  permissions: string[];
}

export interface QueryUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  role?: string;
}

export interface CreateUserPayload {
  fullName: string;
  email?: string;
  mobile?: string;
  password: string;
  status?: UserStatus;
  roleCodes: string[];
  permissionCodes?: string[];
}

export interface UpdateUserPayload {
  fullName?: string;
  email?: string;
  mobile?: string;
}

export const usersApi = {
  async list(params: QueryUsersParams): Promise<PaginatedResponse<UserListItem>> {
    const res = await apiClient.get<ApiSuccessResponse<UserListItem[]>>('/users', {
      params,
    });
    return {
      items: res.data.data,
      meta: res.data.meta as PaginationMeta,
    };
  },

  async getById(publicId: string): Promise<UserDetail> {
    const res = await apiClient.get<ApiSuccessResponse<UserDetail>>(
      `/users/${publicId}`,
    );
    return res.data.data;
  },

  async create(payload: CreateUserPayload): Promise<UserDetail> {
    const res = await apiClient.post<ApiSuccessResponse<UserDetail>>(
      '/users',
      payload,
    );
    return res.data.data;
  },

  async update(publicId: string, payload: UpdateUserPayload): Promise<UserDetail> {
    const res = await apiClient.patch<ApiSuccessResponse<UserDetail>>(
      `/users/${publicId}`,
      payload,
    );
    return res.data.data;
  },

  async updateStatus(publicId: string, status: UserStatus): Promise<UserDetail> {
    const res = await apiClient.patch<ApiSuccessResponse<UserDetail>>(
      `/users/${publicId}/status`,
      { status },
    );
    return res.data.data;
  },

  async assignRoles(publicId: string, roleCodes: string[]): Promise<UserDetail> {
    const res = await apiClient.put<ApiSuccessResponse<UserDetail>>(
      `/users/${publicId}/roles`,
      { roleCodes },
    );
    return res.data.data;
  },

  async assignPermissions(
    publicId: string,
    payload: { permissionCodes?: string[]; resetToRoleDefaults?: boolean },
  ): Promise<UserDetail> {
    const res = await apiClient.put<ApiSuccessResponse<UserDetail>>(
      `/users/${publicId}/permissions`,
      payload,
    );
    return res.data.data;
  },

  async triggerPasswordReset(publicId: string): Promise<void> {
    await apiClient.post(`/users/${publicId}/reset-password`);
  },
};
