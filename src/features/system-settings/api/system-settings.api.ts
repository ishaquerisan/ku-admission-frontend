import { useQuery } from '@tanstack/react-query';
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

export interface PortalControlsState {
  studentProfileEditAllowed: boolean;
  studentOptionChangeAllowed: boolean;
  studentCorrectionRequestAllowed: boolean;
  collegeAdmissionOpen: boolean;
  collegeSpotAdmissionOpen: boolean;
  allotmentFeePaymentOpen: boolean;
  finalAdmittedVerificationOpen: boolean;
  maintenanceMode: boolean;
}

export const DEFAULT_PORTAL_CONTROLS: PortalControlsState = {
  studentProfileEditAllowed: true,
  studentOptionChangeAllowed: true,
  studentCorrectionRequestAllowed: true,
  collegeAdmissionOpen: true,
  collegeSpotAdmissionOpen: true,
  allotmentFeePaymentOpen: true,
  finalAdmittedVerificationOpen: true,
  maintenanceMode: false,
};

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

export function usePortalControls(): PortalControlsState {
  const { data } = useQuery({
    queryKey: ['system-settings', 'public'],
    queryFn: systemSettingsApi.getPublic,
    staleTime: 30 * 1000,
    retry: false,
  });

  if (!data) return DEFAULT_PORTAL_CONTROLS;

  const bool = (key: string, fallback: boolean) =>
    typeof data[key] === 'boolean'
      ? (data[key] as boolean)
      : data[key] === 'false'
        ? false
        : data[key] === 'true'
          ? true
          : fallback;

  return {
    studentProfileEditAllowed: bool('student_profile_edit_allowed', true),
    studentOptionChangeAllowed: bool('student_option_change_allowed', true),
    studentCorrectionRequestAllowed: bool('student_correction_request_allowed', true),
    collegeAdmissionOpen: bool('college_admission_open', true),
    collegeSpotAdmissionOpen: bool('college_spot_admission_open', true),
    allotmentFeePaymentOpen: bool('allotment_fee_payment_open', true),
    finalAdmittedVerificationOpen: bool('final_admitted_verification_open', true),
    maintenanceMode: bool('maintenance_mode', false),
  };
}
