import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthProvider';
import { setActiveAdmissionContext } from '@/lib/api-client';
import {
  AdmissionCycleItem,
  admissionsPlatformApi,
  AdmissionTypeItem,
} from '@/features/admissions-platform/api/admissions-platform.api';

interface AdmissionContextValue {
  activeAdmissionType: AdmissionTypeItem | null;
  activeAdmissionCycle: AdmissionCycleItem | null;
  availableAdmissionTypes: AdmissionTypeItem[];
  availableCycles: AdmissionCycleItem[];
  isLoading: boolean;
  switchAdmissionType: (typePublicId: string) => void;
  switchAdmissionCycle: (cyclePublicId: string) => void;
}

const STORAGE_TYPE_KEY = 'ku_active_admission_type_id';
const STORAGE_CYCLE_KEY = 'ku_active_admission_cycle_id';

const AdmissionContext = React.createContext<AdmissionContextValue>({
  activeAdmissionType: null,
  activeAdmissionCycle: null,
  availableAdmissionTypes: [],
  availableCycles: [],
  isLoading: false,
  switchAdmissionType: () => {},
  switchAdmissionCycle: () => {},
});

export function AdmissionContextProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedTypeId, setSelectedTypeId] = React.useState<string>(
    () => sessionStorage.getItem(STORAGE_TYPE_KEY) || '',
  );
  const [selectedCycleId, setSelectedCycleId] = React.useState<string>(
    () => sessionStorage.getItem(STORAGE_CYCLE_KEY) || '',
  );

  const isStaffOrAdmin = Boolean(
    isAuthenticated && user && !user.roles.every((r) => r.code === 'STUDENT'),
  );

  const contextQuery = useQuery({
    queryKey: ['admission-context', user?.publicId],
    queryFn: admissionsPlatformApi.getContext,
    enabled: isStaffOrAdmin,
    staleTime: 2 * 60 * 1000,
  });

  const availableAdmissionTypes = React.useMemo(
    () => contextQuery.data?.admissionTypes ?? [],
    [contextQuery.data?.admissionTypes],
  );
  const allCycles = React.useMemo(
    () => contextQuery.data?.admissionCycles ?? [],
    [contextQuery.data?.admissionCycles],
  );

  // Always validate selected stream against backend-permitted list (never trust storage alone)
  const activeAdmissionType = React.useMemo(() => {
    if (availableAdmissionTypes.length === 0) return null;
    const found = availableAdmissionTypes.find((t) => t.publicId === selectedTypeId);
    return found ?? availableAdmissionTypes[0];
  }, [availableAdmissionTypes, selectedTypeId]);

  const availableCycles = React.useMemo(() => {
    if (!activeAdmissionType) return [];
    return allCycles.filter((c) => c.admissionType?.publicId === activeAdmissionType.publicId);
  }, [allCycles, activeAdmissionType]);

  const activeAdmissionCycle = React.useMemo(() => {
    if (availableCycles.length === 0) return null;
    const found = availableCycles.find((c) => c.publicId === selectedCycleId);
    return found ?? availableCycles[0];
  }, [availableCycles, selectedCycleId]);

  const invalidateStreamScopedQueries = React.useCallback(() => {
    // Invalidate all stream-separated queries so UG and PG data never bleed into each other.
    // Common platform queries (colleges, university, users, roles, academic-years, boards) stay shared.
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['courses'] });
    queryClient.invalidateQueries({ queryKey: ['college-course-offerings'] });
    queryClient.invalidateQueries({ queryKey: ['applications'] });
    queryClient.invalidateQueries({ queryKey: ['admin-applications'] });
    queryClient.invalidateQueries({ queryKey: ['course-eligibility-rules'] });
    queryClient.invalidateQueries({ queryKey: ['eligibility-rules'] });
    queryClient.invalidateQueries({ queryKey: ['course-index-rules'] });
    queryClient.invalidateQueries({ queryKey: ['index-rules'] });
    queryClient.invalidateQueries({ queryKey: ['course-evaluations'] });
    queryClient.invalidateQueries({ queryKey: ['calculation-batches'] });
    queryClient.invalidateQueries({ queryKey: ['ranking-policies'] });
    queryClient.invalidateQueries({ queryKey: ['admission-cycles'] });
    queryClient.invalidateQueries({ queryKey: ['reservation-policy-sets'] });
    queryClient.invalidateQueries({ queryKey: ['seat-matrix-batches'] });
    queryClient.invalidateQueries({ queryKey: ['seat-matrices'] });
    queryClient.invalidateQueries({ queryKey: ['rank-list-policies'] });
    queryClient.invalidateQueries({ queryKey: ['rank-list-batches'] });
    queryClient.invalidateQueries({ queryKey: ['rank-lists'] });
    queryClient.invalidateQueries({ queryKey: ['allotment-rounds'] });
    queryClient.invalidateQueries({ queryKey: ['allotment-runs'] });
    queryClient.invalidateQueries({ queryKey: ['admission-confirmation-students'] });
    queryClient.invalidateQueries({ queryKey: ['admission-fee-schedules'] });
    queryClient.invalidateQueries({ queryKey: ['admission-payments-summary'] });
    queryClient.invalidateQueries({ queryKey: ['college-operations'] });
    queryClient.invalidateQueries({ queryKey: ['college-ops'] });
  }, [queryClient]);

  // Keep Axios X-Admission-Type-Id / X-Admission-Cycle-Id headers synchronized
  React.useEffect(() => {
    if (!isStaffOrAdmin) {
      setActiveAdmissionContext(null, null);
      return;
    }
    const typeId = activeAdmissionType?.publicId ?? null;
    const cycleId = activeAdmissionCycle?.publicId ?? null;
    setActiveAdmissionContext(typeId, cycleId);
    if (typeId) {
      sessionStorage.setItem(STORAGE_TYPE_KEY, typeId);
      invalidateStreamScopedQueries();
    }
  }, [
    isStaffOrAdmin,
    activeAdmissionType?.publicId,
    activeAdmissionCycle?.publicId,
    invalidateStreamScopedQueries,
  ]);

  const switchAdmissionType = React.useCallback(
    (typePublicId: string) => {
      setSelectedTypeId(typePublicId);
      setSelectedCycleId('');
      sessionStorage.setItem(STORAGE_TYPE_KEY, typePublicId);
      sessionStorage.removeItem(STORAGE_CYCLE_KEY);
      setActiveAdmissionContext(typePublicId, null);
      invalidateStreamScopedQueries();
    },
    [invalidateStreamScopedQueries],
  );

  const switchAdmissionCycle = React.useCallback(
    (cyclePublicId: string) => {
      setSelectedCycleId(cyclePublicId);
      sessionStorage.setItem(STORAGE_CYCLE_KEY, cyclePublicId);
      setActiveAdmissionContext(activeAdmissionType?.publicId ?? null, cyclePublicId);
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['course-evaluations'] });
    },
    [activeAdmissionType?.publicId, queryClient],
  );

  const value = React.useMemo(
    () => ({
      activeAdmissionType,
      activeAdmissionCycle,
      availableAdmissionTypes,
      availableCycles,
      isLoading: contextQuery.isLoading,
      switchAdmissionType,
      switchAdmissionCycle,
    }),
    [
      activeAdmissionType,
      activeAdmissionCycle,
      availableAdmissionTypes,
      availableCycles,
      contextQuery.isLoading,
      switchAdmissionType,
      switchAdmissionCycle,
    ],
  );

  return <AdmissionContext.Provider value={value}>{children}</AdmissionContext.Provider>;
}

export function useAdmissionContext() {
  return React.useContext(AdmissionContext);
}
