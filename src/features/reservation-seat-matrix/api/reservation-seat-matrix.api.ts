import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';

export interface ReservationCategoryItem {
  publicId: string;
  code: string;
  name: string;
  categoryType: string;
  seatTypeDefault: string;
  parentId: number | null;
  subcategories?: ReservationCategoryItem[];
}

export interface PolicyPoolAllocationItem {
  publicId: string;
  allocationMethod: 'PERCENTAGE' | 'FIXED_COUNT' | 'REMAINDER';
  allocationValue: string | null;
  percentageBase: 'SANCTIONED_INTAKE' | 'PARENT_POOL';
  priorityOrder: number;
  category?: { publicId: string; code: string; name: string };
  subcategory?: { publicId: string; code: string; name: string } | null;
}

export interface PolicyPoolItem {
  publicId: string;
  poolCode: string;
  poolName: string;
  poolType: string;
  basePercentage: string | null;
  fixedSeatCount: number | null;
  sequence: number;
  allocations?: PolicyPoolAllocationItem[];
}

export interface AdditionalSeatRuleItem {
  publicId: string;
  code: string;
  name: string;
  seatBasis: 'PERCENTAGE' | 'FIXED_COUNT' | 'UP_TO_COUNT';
  seatValue: string;
  unitScope: string;
  isReassignable: boolean;
  requiresUniversityApproval: boolean;
  sourceReference: string | null;
  notes: string | null;
  category?: { publicId: string; code: string; name: string };
}

export interface ConversionRuleItem {
  publicId: string;
  conversionSequence: number;
  conversionCondition: string | null;
  requiresSpecialAllotment: boolean;
  requiresPublicNotification: boolean;
  effectiveStage: string;
  sourceCategory?: { publicId: string; code: string; name: string };
  targetCategory?: { publicId: string; code: string; name: string };
}

export interface PolicyVersionItem {
  publicId: string;
  versionNumber: number;
  roundingMethod: string;
  status: string;
  sourceReference: string | null;
  policyNotes: string | null;
  academicYear?: { publicId: string; code: string; name: string };
  admissionCycle?: { publicId: string; code: string; name: string } | null;
  policySet?: { publicId: string; code: string; name: string };
  pools?: PolicyPoolItem[];
  additionalSeatRules?: AdditionalSeatRuleItem[];
  conversionRules?: ConversionRuleItem[];
}

export interface PolicySetItem {
  publicId: string;
  code: string;
  name: string;
  description: string | null;
  scopeLevel: string;
  admissionType?: { publicId: string; code: string; name: string };
  versions?: PolicyVersionItem[];
}

export interface SimulationOutput {
  status: string;
  sanctionedIntake: number;
  regularSeatTotal: number;
  additionalSeatTotal: number;
  grandTotal: number;
  hasUnresolvedFractions: boolean;
  validationIssues: string[];
  details: Array<{
    poolCode: string;
    poolName: string;
    categoryCode: string;
    categoryName: string;
    subcategoryCode: string | null;
    seatType: 'REGULAR' | 'ADDITIONAL';
    calculationBase: number;
    percentageApplied: number | null;
    unroundedValue: number;
    allocatedSeatCount: number;
    suggestedSeatCount: number;
    roundingAdjustment: number;
    explanation: string;
  }>;
}

export interface SeatMatrixBatchItem {
  publicId: string;
  batchNumber: string;
  generationMode: 'PREVIEW' | 'OFFICIAL';
  status: string;
  totalOfferings: number;
  generatedCount: number;
  needsReviewCount: number;
  failedCount: number;
  createdAt: string;
}

export interface SeatMatrixDetailRow {
  publicId: string;
  poolCode: string;
  poolName: string;
  seatType: 'REGULAR' | 'ADDITIONAL';
  calculationBase: string;
  percentageApplied: string | null;
  unroundedValue: string;
  allocatedSeatCount: number;
  roundingAdjustment: string;
  explanation: string | null;
  category?: { code: string; name: string };
  subcategory?: { code: string; name: string } | null;
}

export interface SeatMatrixItem {
  publicId: string;
  matrixVersion: number;
  sanctionedIntake: number;
  regularSeatTotal: number;
  additionalSeatTotal: number;
  grandTotal: number;
  status: string;
  validationIssues: string[] | null;
  generatedAt: string;
  offering?: {
    publicId: string;
    collegeCourse?: {
      college?: { collegeCode: string; name: string; district: string };
      course?: { programmeCode: string; programmeName: string };
    };
  };
  policyVersion?: {
    publicId: string;
    versionNumber: number;
    policySet?: { code: string; name: string };
  } | null;
  details?: SeatMatrixDetailRow[];
}

export const reservationSeatMatrixApi = {
  async listCategories() {
    const res = await apiClient.get<ApiSuccessResponse<ReservationCategoryItem[]>>(
      '/reservation/categories',
    );
    return res.data.data;
  },

  async listPolicySets() {
    const res = await apiClient.get<ApiSuccessResponse<PolicySetItem[]>>(
      '/reservation/policy-sets',
    );
    return res.data.data;
  },

  async createPolicySet(payload: { code: string; name: string; description?: string }) {
    const res = await apiClient.post<ApiSuccessResponse<PolicySetItem>>(
      '/reservation/policy-sets',
      payload,
    );
    return res.data.data;
  },

  async createPolicyVersion(
    setPublicId: string,
    payload: {
      academicYearPublicId: string;
      roundingMethod?: string;
      sourceReference?: string;
      policyNotes?: string;
    },
  ) {
    const res = await apiClient.post<ApiSuccessResponse<PolicyVersionItem>>(
      `/reservation/policy-sets/${setPublicId}/versions`,
      payload,
    );
    return res.data.data;
  },

  async getPolicyVersion(versionPublicId: string) {
    const res = await apiClient.get<ApiSuccessResponse<PolicyVersionItem>>(
      `/reservation/policy-versions/${versionPublicId}`,
    );
    return res.data.data;
  },

  async updatePolicyVersion(
    versionPublicId: string,
    payload: { roundingMethod?: string; sourceReference?: string; policyNotes?: string },
  ) {
    const res = await apiClient.patch<ApiSuccessResponse<PolicyVersionItem>>(
      `/reservation/policy-versions/${versionPublicId}`,
      payload,
    );
    return res.data.data;
  },

  async validatePolicyVersion(versionPublicId: string) {
    const res = await apiClient.post<
      ApiSuccessResponse<{ isValid: boolean; errors: string[]; warnings: string[] }>
    >(`/reservation/policy-versions/${versionPublicId}/validate`, {});
    return res.data.data;
  },

  async simulatePolicyVersion(versionPublicId: string, sanctionedIntake: number) {
    const res = await apiClient.post<ApiSuccessResponse<SimulationOutput>>(
      `/reservation/policy-versions/${versionPublicId}/simulate`,
      { sanctionedIntake },
    );
    return res.data.data;
  },

  async submitPolicyVersion(versionPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<PolicyVersionItem>>(
      `/reservation/policy-versions/${versionPublicId}/submit`,
      {},
    );
    return res.data.data;
  },

  async approvePolicyVersion(versionPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<PolicyVersionItem>>(
      `/reservation/policy-versions/${versionPublicId}/approve`,
      {},
    );
    return res.data.data;
  },

  async publishPolicyVersion(versionPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<PolicyVersionItem>>(
      `/reservation/policy-versions/${versionPublicId}/publish`,
      {},
    );
    return res.data.data;
  },

  async listBatches(cyclePublicId: string) {
    const res = await apiClient.get<ApiSuccessResponse<SeatMatrixBatchItem[]>>(
      `/admission-cycles/${cyclePublicId}/seat-matrix/batches`,
    );
    return res.data.data;
  },

  async generatePreviewBatch(cyclePublicId: string, offeringPublicIds?: string[]) {
    const res = await apiClient.post<ApiSuccessResponse<SeatMatrixBatchItem>>(
      `/admission-cycles/${cyclePublicId}/seat-matrix/preview`,
      offeringPublicIds && offeringPublicIds.length > 0 ? { offeringPublicIds } : {},
    );
    return res.data.data;
  },

  async generateOfficialBatch(cyclePublicId: string, offeringPublicIds?: string[]) {
    const res = await apiClient.post<ApiSuccessResponse<SeatMatrixBatchItem>>(
      `/admission-cycles/${cyclePublicId}/seat-matrix/batches`,
      {
        generationMode: 'OFFICIAL',
        ...(offeringPublicIds && offeringPublicIds.length > 0 ? { offeringPublicIds } : {}),
      },
    );
    return res.data.data;
  },

  async getGroupedOfferingsForCycle(cyclePublicId: string) {
    const res = await apiClient.get<
      ApiSuccessResponse<
        Array<{
          groupKey:
            | 'GOVT'
            | 'AIDED_NON_MINORITY'
            | 'AIDED_MINORITY'
            | 'AIDED_SELF_FINANCING'
            | 'UNAIDED_SELF_FINANCING';
          title: string;
          subtitle: string;
          badge: string;
          collegeCount: number;
          offeringCount: number;
          offeringPublicIds: string[];
          managementTypes: string[];
          generatedCount: number;
          needsReviewCount: number;
          publishedCount: number;
          missingIntakeCount: number;
          matchedPolicy: {
            policySetName: string;
            policySetCode: string;
            versionNumber: number;
            status: string;
            roundingMethod: string;
          } | null;
          offerings: Array<{
            offeringPublicId: string;
            collegePublicId: string;
            collegeCode: string;
            collegeName: string;
            collegeTypeCode: string;
            managementTypeName: string;
            minorityStatus: boolean;
            district: string;
            courseCode: string;
            courseName: string;
            isSelfFinancing: boolean;
            canToggleSelfFinancing: boolean;
            sanctionedIntake: number | null;
            matrixStatus: string | null;
            matrixPublicId: string | null;
            totalAllocatedSeats: number | null;
            patternCode: string | null;
            savedAllocations: Array<{
              categoryCode: string;
              poolCode: string;
              poolName: string;
              seatType: 'REGULAR' | 'ADDITIONAL';
              percentageApplied: number | null;
              allocatedSeatCount: number;
            }>;
          }>;
        }>
      >
    >(`/admission-cycles/${cyclePublicId}/seat-matrix/groups`);
    return res.data.data;
  },

  async saveOfferingSeatMatrix(
    cyclePublicId: string,
    payload: {
      offeringPublicId: string;
      sanctionedIntake: number;
      patternCode?: string;
      isSelfFinancing?: boolean;
      approveAndPublish?: boolean;
      remarks?: string;
      allocations: Array<{
        categoryCode: string;
        poolCode: string;
        poolName: string;
        seatType: 'REGULAR' | 'ADDITIONAL';
        percentageApplied?: number;
        allocatedSeatCount: number;
      }>;
    },
  ) {
    const res = await apiClient.post<
      ApiSuccessResponse<{
        publicId: string;
        status: string;
        sanctionedIntake: number;
        regularSeatTotal: number;
        additionalSeatTotal: number;
        grandTotal: number;
        matrixVersion: number;
      }>
    >(`/admission-cycles/${cyclePublicId}/seat-matrix/offering-save`, payload);
    return res.data.data;
  },

  async autoGenerateSeatMatrices(
    cyclePublicId: string,
    payload: {
      collegePublicId?: string;
      coursePublicId?: string;
      courseCode?: string;
    },
  ) {
    const res = await apiClient.post<
      ApiSuccessResponse<{
        totalOfferings: number;
        generatedCount: number;
        skippedNoSeatsCount: number;
        skippedOfferings: string[];
      }>
    >(`/admission-cycles/${cyclePublicId}/seat-matrix/auto-generate`, payload);
    return res.data.data;
  },

  async listMatricesForCycle(cyclePublicId: string) {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        summary: {
          totalMatrices: number;
          publishedCount: number;
          needsReviewCount: number;
          totalSanctionedIntake: number;
          totalRegularSeats: number;
          totalAdditionalSeats: number;
          totalGrandCapacity: number;
        };
        items: SeatMatrixItem[];
      }>
    >(`/admission-cycles/${cyclePublicId}/seat-matrices`);
    return res.data.data;
  },

  async submitBatch(batchPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<SeatMatrixBatchItem>>(
      `/seat-matrix/batches/${batchPublicId}/submit`,
      {},
    );
    return res.data.data;
  },

  async approveBatch(batchPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<SeatMatrixBatchItem>>(
      `/seat-matrix/batches/${batchPublicId}/approve`,
      {},
    );
    return res.data.data;
  },

  async publishBatch(batchPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<SeatMatrixBatchItem>>(
      `/seat-matrix/batches/${batchPublicId}/publish`,
      {},
    );
    return res.data.data;
  },

  async resolveManualSeats(
    matrixPublicId: string,
    payload: {
      allocations: Array<{ detailPublicId: string; allocatedSeatCount: number }>;
      reason: string;
      orderReference?: string;
    },
  ) {
    const res = await apiClient.post<ApiSuccessResponse<SeatMatrixItem>>(
      `/seat-matrix/${matrixPublicId}/resolve-manual-seats`,
      payload,
    );
    return res.data.data;
  },
};
