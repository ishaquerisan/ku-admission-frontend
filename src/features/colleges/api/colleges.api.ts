import { apiClient } from '@/lib/api-client';
import type {
  ApiSuccessResponse,
  PaginatedResponse,
  PaginationMeta,
} from '@/types/api';

export interface LookupItem {
  publicId: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

export type CollegeStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'ARCHIVED';

export interface CollegeItem {
  publicId: string;
  collegeCode: string;
  name: string;
  shortName: string | null;
  establishmentYear: number | null;
  collegeType: LookupItem | null;
  managementType: LookupItem | null;
  minorityStatus: boolean;
  minorityType: LookupItem | null;
  managingCommunity: string | null;
  institutionCategory: string | null;
  addressLine1: string;
  addressLine2: string | null;
  locality: string | null;
  postOffice: string | null;
  pinCode: string;
  district: string;
  taluk: string | null;
  state: string;
  country: string;
  officialEmail: string;
  officialPhone: string;
  website: string | null;
  principalName: string | null;
  principalContact: string | null;
  participatesInCap: boolean;
  hasManagementRoute: boolean;
  hasCommunityRoute: boolean;
  status: CollegeStatus;
  internalRemarks: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CollegeStaffItem {
  userPublicId: string;
  fullName: string;
  email: string | null;
  mobile: string | null;
  status: string;
  isPrimary: boolean;
  assignedAt: string;
  roles: string[];
}

export interface CollegeCourseMappingItem {
  publicId: string;
  collegeProgrammeCode: string | null;
  isActive: boolean;
  course: {
    publicId: string;
    programmeCode: string;
    programmeName: string;
    programmeLevel: string;
    categoryName: string | null;
    status: string;
  };
}

export const collegesApi = {
  async list(params: Record<string, string | number | undefined>): Promise<PaginatedResponse<CollegeItem>> {
    const res = await apiClient.get<ApiSuccessResponse<CollegeItem[]>>('/colleges', { params });
    return { items: res.data.data, meta: res.data.meta as PaginationMeta };
  },
  async getById(publicId: string): Promise<CollegeItem> {
    const res = await apiClient.get<ApiSuccessResponse<CollegeItem>>(`/colleges/${publicId}`);
    return res.data.data;
  },
  async create(payload: Record<string, unknown>): Promise<CollegeItem> {
    const res = await apiClient.post<ApiSuccessResponse<CollegeItem>>('/colleges', payload);
    return res.data.data;
  },
  async update(publicId: string, payload: Record<string, unknown>): Promise<CollegeItem> {
    const res = await apiClient.patch<ApiSuccessResponse<CollegeItem>>(`/colleges/${publicId}`, payload);
    return res.data.data;
  },
  async updateStatus(publicId: string, status: CollegeStatus): Promise<CollegeItem> {
    const res = await apiClient.patch<ApiSuccessResponse<CollegeItem>>(`/colleges/${publicId}/status`, { status });
    return res.data.data;
  },
  async getCourses(publicId: string): Promise<CollegeCourseMappingItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<CollegeCourseMappingItem[]>>(`/colleges/${publicId}/courses`);
    return res.data.data;
  },
  async getStaff(publicId: string): Promise<CollegeStaffItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<CollegeStaffItem[]>>(`/colleges/${publicId}/staff`);
    return res.data.data;
  },
  async createStaff(
    publicId: string,
    payload: { fullName: string; email: string; mobile?: string; password: string },
  ): Promise<CollegeStaffItem[]> {
    const res = await apiClient.post<ApiSuccessResponse<CollegeStaffItem[]>>(
      `/colleges/${publicId}/staff`,
      payload,
    );
    return res.data.data;
  },
  async updateStaff(
    publicId: string,
    userPublicId: string,
    payload: {
      fullName?: string;
      email?: string;
      mobile?: string;
      password?: string;
      status?: 'ACTIVE' | 'INACTIVE';
    },
  ): Promise<CollegeStaffItem[]> {
    const res = await apiClient.patch<ApiSuccessResponse<CollegeStaffItem[]>>(
      `/colleges/${publicId}/staff/${userPublicId}`,
      payload,
    );
    return res.data.data;
  },
  async removeStaff(publicId: string, userPublicId: string): Promise<CollegeStaffItem[]> {
    const res = await apiClient.delete<ApiSuccessResponse<CollegeStaffItem[]>>(
      `/colleges/${publicId}/staff/${userPublicId}`,
    );
    return res.data.data;
  },

  async listCollegeTypes(): Promise<LookupItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<LookupItem[]>>('/college-types');
    return res.data.data;
  },
  async createCollegeType(payload: { code: string; name: string; description?: string }): Promise<LookupItem> {
    const res = await apiClient.post<ApiSuccessResponse<LookupItem>>('/college-types', payload);
    return res.data.data;
  },
  async updateCollegeType(publicId: string, payload: { name?: string; description?: string; isActive?: boolean }): Promise<LookupItem> {
    const res = await apiClient.patch<ApiSuccessResponse<LookupItem>>(`/college-types/${publicId}`, payload);
    return res.data.data;
  },

  async listManagementTypes(): Promise<LookupItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<LookupItem[]>>('/management-types');
    return res.data.data;
  },
  async createManagementType(payload: { code: string; name: string; description?: string }): Promise<LookupItem> {
    const res = await apiClient.post<ApiSuccessResponse<LookupItem>>('/management-types', payload);
    return res.data.data;
  },
  async updateManagementType(publicId: string, payload: { name?: string; description?: string; isActive?: boolean }): Promise<LookupItem> {
    const res = await apiClient.patch<ApiSuccessResponse<LookupItem>>(`/management-types/${publicId}`, payload);
    return res.data.data;
  },

  async listMinorityTypes(): Promise<LookupItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<LookupItem[]>>('/minority-types');
    return res.data.data;
  },
};
