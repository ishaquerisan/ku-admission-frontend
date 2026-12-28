import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';

export interface UniversityProfile {
  publicId: string;
  universityName: string;
  shortName: string;
  universityCode: string;
  addressLine1: string;
  addressLine2: string | null;
  district: string;
  state: string;
  country: string;
  pinCode: string | null;
  officialEmail: string;
  officialPhone: string;
  website: string | null;
  logoFileReference: string | null;
  isActive: boolean;
  updatedAt: string;
}

export const universitiesApi = {
  async getProfile(): Promise<UniversityProfile> {
    const res = await apiClient.get<ApiSuccessResponse<UniversityProfile>>(
      '/university-profile',
    );
    return res.data.data;
  },

  async updateProfile(
    payload: Partial<Omit<UniversityProfile, 'publicId' | 'universityCode' | 'updatedAt'>>,
  ): Promise<UniversityProfile> {
    const res = await apiClient.patch<ApiSuccessResponse<UniversityProfile>>(
      '/university-profile',
      payload,
    );
    return res.data.data;
  },
};
