import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';

export interface PermissionItem {
  publicId: string;
  name: string;
  code: string;
  module: string;
  action: string;
  description: string | null;
}

export interface RoleListItem {
  publicId: string;
  name: string;
  code: string;
  description: string | null;
  isSystemRole: boolean;
  isActive: boolean;
  permissionCount: number;
  userCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoleDetail {
  publicId: string;
  name: string;
  code: string;
  description: string | null;
  isSystemRole: boolean;
  isActive: boolean;
  userCount: number;
  permissions: PermissionItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateRolePayload {
  name: string;
  code: string;
  description?: string;
}

export interface UpdateRolePayload {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export const rolesPermissionsApi = {
  async listRoles(): Promise<RoleListItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<RoleListItem[]>>('/roles');
    return res.data.data;
  },

  async getRole(publicId: string): Promise<RoleDetail> {
    const res = await apiClient.get<ApiSuccessResponse<RoleDetail>>(
      `/roles/${publicId}`,
    );
    return res.data.data;
  },

  async createRole(payload: CreateRolePayload): Promise<RoleDetail> {
    const res = await apiClient.post<ApiSuccessResponse<RoleDetail>>(
      '/roles',
      payload,
    );
    return res.data.data;
  },

  async updateRole(
    publicId: string,
    payload: UpdateRolePayload,
  ): Promise<RoleDetail> {
    const res = await apiClient.patch<ApiSuccessResponse<RoleDetail>>(
      `/roles/${publicId}`,
      payload,
    );
    return res.data.data;
  },

  async assignRolePermissions(
    publicId: string,
    permissionCodes: string[],
  ): Promise<RoleDetail> {
    const res = await apiClient.put<ApiSuccessResponse<RoleDetail>>(
      `/roles/${publicId}/permissions`,
      { permissionCodes },
    );
    return res.data.data;
  },

  async listPermissions(): Promise<PermissionItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<PermissionItem[]>>(
      '/permissions',
    );
    return res.data.data;
  },
};
