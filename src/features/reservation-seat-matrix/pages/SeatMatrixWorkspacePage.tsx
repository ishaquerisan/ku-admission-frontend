import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calculator,
  CheckCircle2,
  Eye,
  Filter,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
import { reservationSeatMatrixApi } from '../api/reservation-seat-matrix.api';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

type PatternCode =
  | 'GOVT_GENERAL'
  | 'GOVT_WAYANAD'
  | 'AIDED_NON_MINORITY'
  | 'AIDED_MINORITY'
  | 'SELF_FINANCING';

interface SeatRowDraft {
  key: string;
  categoryCode: string;
  poolCode: string;
  poolName: string;
  seatType: 'REGULAR' | 'ADDITIONAL';
  percentageApplied: number | null;
  allocatedSeatCount: number;
}

const SEAT_PATTERNS: Record<
  PatternCode,
  {
    label: string;
    isSelfFinancing: boolean;
    shares: Array<{ categoryCode: string; poolCode: string; poolName: string; pct: number }>;
  }
> = {
  GOVT_GENERAL: {
    label: 'Government (General: Open 60%, SEBC 20%, SC 15%, ST 5%)',
    isSelfFinancing: false,
    shares: [
      { categoryCode: 'OPEN', poolCode: 'OPEN_MERIT', poolName: 'Open Merit', pct: 60 },
      { categoryCode: 'ETB', poolCode: 'SEBC_ETB', poolName: 'SEBC — ETB', pct: 8 },
      { categoryCode: 'MU', poolCode: 'SEBC_MU', poolName: 'SEBC — Muslim', pct: 7 },
      { categoryCode: 'LC', poolCode: 'SEBC_LC', poolName: 'SEBC — LC', pct: 1 },
      { categoryCode: 'OBX', poolCode: 'SEBC_OBX', poolName: 'SEBC — OBX', pct: 1 },
      { categoryCode: 'OBH', poolCode: 'SEBC_OBH', poolName: 'SEBC — OBH', pct: 3 },
      { categoryCode: 'SC', poolCode: 'SC', poolName: 'Scheduled Caste (SC)', pct: 15 },
      { categoryCode: 'ST', poolCode: 'ST', poolName: 'Scheduled Tribe (ST)', pct: 5 },
    ],
  },
  GOVT_WAYANAD: {
    label: 'Government (Wayanad: Open 60%, SEBC 20%, SC 5%, ST 15%)',
    isSelfFinancing: false,
    shares: [
      { categoryCode: 'OPEN', poolCode: 'OPEN_MERIT', poolName: 'Open Merit', pct: 60 },
      { categoryCode: 'ETB', poolCode: 'SEBC_ETB', poolName: 'SEBC — ETB', pct: 8 },
      { categoryCode: 'MU', poolCode: 'SEBC_MU', poolName: 'SEBC — Muslim', pct: 7 },
      { categoryCode: 'LC', poolCode: 'SEBC_LC', poolName: 'SEBC — LC', pct: 1 },
      { categoryCode: 'OBX', poolCode: 'SEBC_OBX', poolName: 'SEBC — OBX', pct: 1 },
      { categoryCode: 'OBH', poolCode: 'SEBC_OBH', poolName: 'SEBC — OBH', pct: 3 },
      { categoryCode: 'SC', poolCode: 'SC', poolName: 'Scheduled Caste (SC)', pct: 5 },
      { categoryCode: 'ST', poolCode: 'ST', poolName: 'Scheduled Tribe (ST)', pct: 15 },
    ],
  },
  AIDED_NON_MINORITY: {
    label: 'Aided Non-Minority (Open 50%, SC 15%, ST 5%, Community 10%, Mgmt 20%)',
    isSelfFinancing: false,
    shares: [
      { categoryCode: 'OPEN', poolCode: 'OPEN_MERIT', poolName: 'Open Merit', pct: 50 },
      { categoryCode: 'SC', poolCode: 'SC', poolName: 'Scheduled Caste (SC)', pct: 15 },
      { categoryCode: 'ST', poolCode: 'ST', poolName: 'Scheduled Tribe (ST)', pct: 5 },
      { categoryCode: 'COMMUNITY', poolCode: 'COMMUNITY', poolName: 'Community Quota', pct: 10 },
      { categoryCode: 'MANAGEMENT', poolCode: 'MANAGEMENT', poolName: 'Management Quota', pct: 20 },
    ],
  },
  AIDED_MINORITY: {
    label: 'Aided Minority (Open 50%, SC 15%, ST 5%, Community 20%, Mgmt 10%)',
    isSelfFinancing: false,
    shares: [
      { categoryCode: 'OPEN', poolCode: 'OPEN_MERIT', poolName: 'Open Merit', pct: 50 },
      { categoryCode: 'SC', poolCode: 'SC', poolName: 'Scheduled Caste (SC)', pct: 15 },
      { categoryCode: 'ST', poolCode: 'ST', poolName: 'Scheduled Tribe (ST)', pct: 5 },
      { categoryCode: 'COMMUNITY', poolCode: 'COMMUNITY', poolName: 'Minority Community Quota', pct: 20 },
      { categoryCode: 'MANAGEMENT', poolCode: 'MANAGEMENT', poolName: 'Management Quota', pct: 10 },
    ],
  },
  SELF_FINANCING: {
    label: 'Self-Financing / Unaided (50% Merit + 50% Management)',
    isSelfFinancing: true,
    shares: [
      { categoryCode: 'OPEN', poolCode: 'MERIT_OPEN', poolName: 'Merit — Open Merit', pct: 30 },
      { categoryCode: 'ETB', poolCode: 'MERIT_ETB', poolName: 'Merit — SEBC ETB', pct: 4 },
      { categoryCode: 'MU', poolCode: 'MERIT_MU', poolName: 'Merit — SEBC Muslim', pct: 3.5 },
      { categoryCode: 'LC', poolCode: 'MERIT_LC', poolName: 'Merit — SEBC LC', pct: 0.5 },
      { categoryCode: 'OBX', poolCode: 'MERIT_OBX', poolName: 'Merit — SEBC OBX', pct: 0.5 },
      { categoryCode: 'OBH', poolCode: 'MERIT_OBH', poolName: 'Merit — SEBC OBH', pct: 1.5 },
      { categoryCode: 'SC', poolCode: 'MERIT_SC', poolName: 'Merit — SC', pct: 7.5 },
      { categoryCode: 'ST', poolCode: 'MERIT_ST', poolName: 'Merit — ST', pct: 2.5 },
      { categoryCode: 'MANAGEMENT', poolCode: 'MANAGEMENT', poolName: 'Management Quota (50%)', pct: 50 },
    ],
  },
};

const ADDITIONAL_OPTIONS = [
  { categoryCode: 'SPORTS', poolCode: 'SPORTS', poolName: 'Sports Quota' },
  { categoryCode: 'PWBD', poolCode: 'ADD_PWBD', poolName: 'PwBD Additional' },
  { categoryCode: 'EWS', poolCode: 'ADD_EWS', poolName: 'EWS Supernumerary' },
  { categoryCode: 'TRANSGENDER', poolCode: 'ADD_TRANSGENDER', poolName: 'Transgender Additional' },
  { categoryCode: 'ISLAND_NOMINEE', poolCode: 'ADD_ISLAND', poolName: 'Island Nominee' },
];

function computeSplit(totalSeats: number, pattern: PatternCode): SeatRowDraft[] {
  const shares = SEAT_PATTERNS[pattern].shares;
  const exact = shares.map((s, idx) => {
    const raw = (totalSeats * s.pct) / 100;
    const fl = Math.floor(raw);
    return { ...s, idx, floor: fl, frac: raw - fl };
  });
  let rem = totalSeats - exact.reduce((acc, x) => acc + x.floor, 0);
  const byRem = [...exact].sort((a, b) => b.frac - a.frac || a.idx - b.idx);
  for (const item of byRem) {
    if (rem <= 0) break;
    item.floor += 1;
    rem -= 1;
  }
  const regularRows: SeatRowDraft[] = exact
    .sort((a, b) => a.idx - b.idx)
    .map((x) => ({
      key: `${x.poolCode}-${x.categoryCode}`,
      categoryCode: x.categoryCode,
      poolCode: x.poolCode,
      poolName: x.poolName,
      seatType: 'REGULAR',
      percentageApplied: x.pct,
      allocatedSeatCount: x.floor,
    }));

  // Default 2 Sports Quota additional seats per course (editable by Admin; excluded from CAP Allotment)
  regularRows.push({
    key: 'SPORTS-SPORTS-ADDITIONAL',
    categoryCode: 'SPORTS',
    poolCode: 'SPORTS',
    poolName: 'Sports Quota',
    seatType: 'ADDITIONAL',
    percentageApplied: null,
    allocatedSeatCount: totalSeats > 0 ? 2 : 0,
  });

  return regularRows;
}

export function SeatMatrixWorkspacePage() {
  const { activeAdmissionType } = useAdmissionContext();
  const queryClient = useQueryClient();
  const streamCode = activeAdmissionType?.code ?? 'UG';
  const cycleKey = 'default';

  // Generator controls (only College & Course — UG cycle auto-resolved)
  const [genCollegeId, setGenCollegeId] = React.useState<string>('');
  const [genCourseId, setGenCourseId] = React.useState<string>('');

  // Table filters (College-wise, Course-wise, Search)
  const [filterCollegeId, setFilterCollegeId] = React.useState<string>('');
  const [filterCourseId, setFilterCourseId] = React.useState<string>('');
  const [searchText, setSearchText] = React.useState<string>('');

  // View / Edit Split Modal state
  const [editingOffering, setEditingOffering] = React.useState<
    | (Awaited<ReturnType<typeof reservationSeatMatrixApi.getGroupedOfferingsForCycle>>[number]['offerings'][number])
    | null
  >(null);
  const [editTotalSeats, setEditTotalSeats] = React.useState('');
  const [editPattern, setEditPattern] = React.useState<PatternCode>('GOVT_GENERAL');
  const [editRows, setEditRows] = React.useState<SeatRowDraft[]>([]);
  const [addAdditionalCode, setAddAdditionalCode] = React.useState('');

  const groupsQuery = useQuery({
    queryKey: ['seat-matrix-groups', cycleKey],
    queryFn: () => reservationSeatMatrixApi.getGroupedOfferingsForCycle(cycleKey),
  });

  const allOfferings = React.useMemo(
    () => (groupsQuery.data ?? []).flatMap((g) => g.offerings),
    [groupsQuery.data],
  );

  // Distinct colleges & courses from active offerings for dropdowns
  const collegeOptions = React.useMemo(() => {
    const map = new Map<string, { publicId: string; name: string; code: string }>();
    for (const o of allOfferings) {
      if (!map.has(o.collegePublicId)) {
        map.set(o.collegePublicId, {
          publicId: o.collegePublicId,
          name: o.collegeName,
          code: o.collegeCode,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [allOfferings]);

  const courseOptions = React.useMemo(() => {
    const map = new Map<string, { publicId: string; name: string; code: string }>();
    for (const o of allOfferings) {
      if (genCollegeId && o.collegePublicId !== genCollegeId) continue;
      if (!map.has(o.courseCode)) {
        map.set(o.courseCode, {
          publicId: o.courseCode,
          name: o.courseName,
          code: o.courseCode,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [allOfferings, genCollegeId]);

  const generateMutation = useMutation({
    mutationFn: () =>
      reservationSeatMatrixApi.autoGenerateSeatMatrices(cycleKey, {
        collegePublicId: genCollegeId || undefined,
        courseCode: genCourseId || undefined,
      }),
    onSuccess: (res) => {
      if (res.generatedCount > 0 && res.skippedNoSeatsCount === 0) {
        toast.success(
          `Seat matrix generated & published for ${res.generatedCount} course offering(s).`,
        );
      } else if (res.generatedCount > 0 && res.skippedNoSeatsCount > 0) {
        toast.warning(
          `Generated ${res.generatedCount} seat matrix(es). Skipped ${res.skippedNoSeatsCount} course(s) with no seats set in College-Course Offerings.`,
        );
      } else {
        toast.warning(
          `0 generated. Please set Course Seats in College-Course Offerings first.`,
        );
      }
      // Sync bottom table filters to the selected college/course that was just generated
      setFilterCollegeId(genCollegeId);
      setFilterCourseId(genCourseId);
      queryClient.invalidateQueries({ queryKey: ['seat-matrix-groups', cycleKey] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const saveEditMutation = useMutation({
    mutationFn: async () => {
      if (!editingOffering) return;
      const seats = Number(editTotalSeats);
      if (!seats || seats < 1) throw new Error('Enter a valid total seat count.');
      return reservationSeatMatrixApi.saveOfferingSeatMatrix(cycleKey, {
        offeringPublicId: editingOffering.offeringPublicId,
        sanctionedIntake: seats,
        patternCode: editPattern,
        isSelfFinancing: SEAT_PATTERNS[editPattern].isSelfFinancing,
        approveAndPublish: true,
        allocations: editRows.map((r) => ({
          categoryCode: r.categoryCode,
          poolCode: r.poolCode,
          poolName: r.poolName,
          seatType: r.seatType,
          percentageApplied: r.percentageApplied ?? undefined,
          allocatedSeatCount: r.allocatedSeatCount,
        })),
      });
    },
    onSuccess: () => {
      toast.success('Seat matrix saved & approved.');
      queryClient.invalidateQueries({ queryKey: ['seat-matrix-groups', cycleKey] });
      setEditingOffering(null);
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const openEditModal = (off: (typeof allOfferings)[number]) => {
    setEditingOffering(off);
    const ct = off.collegeTypeCode.toUpperCase();
    const detected: PatternCode =
      off.patternCode && off.patternCode in SEAT_PATTERNS
        ? (off.patternCode as PatternCode)
        : ct === 'UNAIDED' || off.isSelfFinancing
          ? 'SELF_FINANCING'
          : ct === 'AIDED'
            ? off.minorityStatus
              ? 'AIDED_MINORITY'
              : 'AIDED_NON_MINORITY'
            : off.district?.toLowerCase().includes('wayanad')
              ? 'GOVT_WAYANAD'
              : 'GOVT_GENERAL';
    setEditPattern(detected);
    const seats = off.sanctionedIntake ?? 0;
    setEditTotalSeats(seats > 0 ? String(seats) : '');
    setAddAdditionalCode('');

    if (off.savedAllocations && off.savedAllocations.length > 0) {
      setEditRows(
        off.savedAllocations.map((a, idx) => ({
          key: `${a.poolCode}-${a.categoryCode}-${idx}`,
          categoryCode: a.categoryCode,
          poolCode: a.poolCode,
          poolName: a.poolName,
          seatType: a.seatType,
          percentageApplied: a.percentageApplied,
          allocatedSeatCount: a.allocatedSeatCount,
        })),
      );
    } else if (seats > 0) {
      setEditRows(computeSplit(seats, detected));
    } else {
      setEditRows(computeSplit(0, detected));
    }
  };

  // Only show GENERATED seat matrices in the bottom table, filtered by College-wise, Course-wise, and Search
  const generatedOfferings = React.useMemo(
    () =>
      allOfferings.filter(
        (o) => Boolean(o.matrixStatus) && o.savedAllocations && o.savedAllocations.length > 0,
      ),
    [allOfferings],
  );

  const generatedCollegeFilterOptions = React.useMemo(() => {
    const map = new Map<string, { publicId: string; name: string; code: string }>();
    for (const o of generatedOfferings) {
      if (!map.has(o.collegePublicId)) {
        map.set(o.collegePublicId, {
          publicId: o.collegePublicId,
          name: o.collegeName,
          code: o.collegeCode,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [generatedOfferings]);

  const generatedCourseFilterOptions = React.useMemo(() => {
    const map = new Map<string, { code: string; name: string }>();
    for (const o of generatedOfferings) {
      if (filterCollegeId && o.collegePublicId !== filterCollegeId) continue;
      if (!map.has(o.courseCode)) {
        map.set(o.courseCode, { code: o.courseCode, name: o.courseName });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [generatedOfferings, filterCollegeId]);

  const filteredOfferings = React.useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return generatedOfferings.filter((o) => {
      if (filterCollegeId && o.collegePublicId !== filterCollegeId) return false;
      if (filterCourseId && o.courseCode !== filterCourseId) return false;
      if (!q) return true;
      return (
        o.collegeName.toLowerCase().includes(q) ||
        o.collegeCode.toLowerCase().includes(q) ||
        o.courseName.toLowerCase().includes(q) ||
        o.courseCode.toLowerCase().includes(q)
      );
    });
  }, [generatedOfferings, filterCollegeId, filterCourseId, searchText]);

  const editRegularTotal = editRows
    .filter((r) => r.seatType === 'REGULAR')
    .reduce((s, r) => s + (Number(r.allocatedSeatCount) || 0), 0);
  const editTarget = Number(editTotalSeats) || 0;
  const editMatched = editTarget > 0 && editRegularTotal === editTarget;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${streamCode} Seat Matrix Generation`}
        description="Automatically calculate and generate category-wise seat splits from each College-Course Offering's Course Type (Govt / Aided / Self-Financing) and Course Seats."
      />

      {/* Top Generator Card (Index-Generation Style) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Calculator className="h-4 w-4 text-primary" />
            Generate Seat Matrix
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label="College (All or Specific)"
              value={genCollegeId}
              onChange={(e) => {
                setGenCollegeId(e.target.value);
                setGenCourseId('');
              }}
            >
              <option value="">All Colleges ({collegeOptions.length})</option>
              {collegeOptions.map((c) => (
                <option key={c.publicId} value={c.publicId}>
                  {c.name} ({c.code})
                </option>
              ))}
            </Select>

            <Select
              label="Programme / Course (All or Specific)"
              value={genCourseId}
              onChange={(e) => setGenCourseId(e.target.value)}
            >
              <option value="">All Courses ({courseOptions.length})</option>
              {courseOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-3 rounded-lg border border-border bg-slate-50/70 p-3.5 text-xs md:grid-cols-3">
            <div>
              <p className="font-semibold text-primary">Government Colleges</p>
              <p className="mt-0.5 text-foreground-muted">
                Open 60% · SEBC 20% (ETB 8, MU 7, LC 1, OBX 1, OBH 3) · SC 15% · ST 5% (Wayanad: SC
                5%, ST 15%)
              </p>
            </div>
            <div>
              <p className="font-semibold text-primary">Aided Colleges (Regular)</p>
              <p className="mt-0.5 text-foreground-muted">
                Non-Minority: Open 50%, SC/ST 20%, Community 10%, Mgmt 20% · Minority: Community
                20%, Mgmt 10%
              </p>
            </div>
            <div>
              <p className="font-semibold text-primary">Self-Financing / Unaided Courses</p>
              <p className="mt-0.5 text-foreground-muted">
                50% Merit (Open 30%, SEBC 10%, SC 7.5%, ST 2.5%) + 50% Management Quota
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              loading={generateMutation.isPending}
              onClick={() => generateMutation.mutate()}
            >
              <Play className="mr-2 h-4 w-4" />
              {genCollegeId || genCourseId
                ? 'Generate Selected Seat Matrix'
                : 'Generate All Seat Matrices (One Click)'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Generated Seat Matrices Table (with College-wise & Course-wise Filters) */}
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Filter className="h-4 w-4 text-primary" />
              Generated Seat Matrices ({filteredOfferings.length})
            </CardTitle>
            {(filterCollegeId || filterCourseId || searchText) && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setFilterCollegeId('');
                  setFilterCourseId('');
                  setSearchText('');
                }}
              >
                <X className="mr-1 h-3.5 w-3.5" />
                Clear Filters
              </Button>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <Select
              label="Filter by College (College-wise)"
              value={filterCollegeId}
              onChange={(e) => {
                setFilterCollegeId(e.target.value);
                setFilterCourseId('');
              }}
            >
              <option value="">All Generated Colleges ({generatedCollegeFilterOptions.length})</option>
              {generatedCollegeFilterOptions.map((c) => (
                <option key={c.publicId} value={c.publicId}>
                  {c.name} ({c.code})
                </option>
              ))}
            </Select>

            <Select
              label="Filter by Course (Course-wise)"
              value={filterCourseId}
              onChange={(e) => setFilterCourseId(e.target.value)}
            >
              <option value="">All Generated Courses ({generatedCourseFilterOptions.length})</option>
              {generatedCourseFilterOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </Select>

            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-muted">
                Search College / Course
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search college or course..."
                  className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="overflow-x-auto">
          {groupsQuery.isLoading ? (
            <p className="text-sm text-foreground-muted">Loading generated seat matrices...</p>
          ) : generatedOfferings.length === 0 ? (
            <p className="text-sm text-foreground-muted">
              No seat matrices generated yet. Select a College and Course above (or All) and click{' '}
              <strong>Generate</strong>.
            </p>
          ) : filteredOfferings.length === 0 ? (
            <p className="text-sm text-foreground-muted">
              No generated seat matrices match your selected College / Course filter.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-slate-50 text-[11px] uppercase text-foreground-muted">
                <tr>
                  <th className="px-3 py-2.5">College</th>
                  <th className="px-3 py-2.5">Course &amp; Type</th>
                  <th className="px-3 py-2.5 text-right">Seats</th>
                  <th className="px-3 py-2.5">Category Split</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredOfferings.map((o) => (
                  <tr key={o.offeringPublicId} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-foreground">{o.collegeName}</p>
                      <p className="font-mono text-[11px] text-foreground-muted">
                        {o.collegeCode} · {o.collegeTypeCode}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-foreground">{o.courseName}</p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-foreground-muted">
                          {o.courseCode}
                        </span>
                        <Badge variant={o.isSelfFinancing ? 'accent' : 'primary'}>
                          {o.isSelfFinancing ? 'Self-Financing' : 'Govt / Aided'}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold">
                      {o.sanctionedIntake ? (
                        o.sanctionedIntake
                      ) : (
                        <span className="text-status-warning">Not set</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {o.savedAllocations && o.savedAllocations.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {o.savedAllocations
                            .filter((a) => a.allocatedSeatCount > 0)
                            .map((a, idx) => (
                              <span
                                key={idx}
                                className="rounded border border-border bg-slate-50 px-1.5 py-0.5 font-mono text-[10px]"
                              >
                                {a.categoryCode}: <strong>{a.allocatedSeatCount}</strong>
                              </span>
                            ))}
                        </div>
                      ) : (
                        <span className="text-foreground-muted">Click Generate above</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge
                        variant={
                          o.matrixStatus === 'PUBLISHED'
                            ? 'success'
                            : o.matrixStatus
                              ? 'warning'
                              : 'muted'
                        }
                      >
                        {o.matrixStatus === 'PUBLISHED'
                          ? 'APPROVED'
                          : o.matrixStatus || 'NOT GENERATED'}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Button size="sm" variant="outline" onClick={() => openEditModal(o)}>
                        <Eye className="h-3.5 w-3.5" />
                        View / Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* View / Edit Individual Seat Split Modal */}
      <Modal
        open={Boolean(editingOffering)}
        onClose={() => setEditingOffering(null)}
        title={
          editingOffering
            ? `${editingOffering.courseName} — Seat Matrix`
            : 'Seat Matrix Details'
        }
        description={
          editingOffering
            ? `${editingOffering.collegeName} (${editingOffering.collegeCode}) · ${editingOffering.collegeTypeCode}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-4">
              <Input
                label="Course Total Seats"
                type="number"
                min={1}
                value={editTotalSeats}
                onChange={(e) => setEditTotalSeats(e.target.value)}
              />
            </div>
            <div className="sm:col-span-5">
              <Select
                label="Course Pattern"
                value={editPattern}
                onChange={(e) => {
                  const pat = e.target.value as PatternCode;
                  setEditPattern(pat);
                  const n = Number(editTotalSeats);
                  if (n > 0) {
                    const addRows = editRows.filter((r) => r.seatType === 'ADDITIONAL');
                    setEditRows([...computeSplit(n, pat), ...addRows]);
                  }
                }}
              >
                {(Object.keys(SEAT_PATTERNS) as PatternCode[]).map((k) => (
                  <option key={k} value={k}>
                    {SEAT_PATTERNS[k].label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-3">
              <Button
                type="button"
                variant="accent"
                className="w-full"
                onClick={() => {
                  const n = Number(editTotalSeats);
                  if (!n || n < 1) {
                    toast.warning('Enter total seats first.');
                    return;
                  }
                  const addRows = editRows.filter((r) => r.seatType === 'ADDITIONAL');
                  setEditRows([...computeSplit(n, editPattern), ...addRows]);
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Suggest
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-primary">
              Category Seat Split
            </span>
            <Badge variant={editMatched ? 'success' : 'danger'}>
              Regular Total: {editRegularTotal} / {editTarget} {editMatched ? '✓' : ''}
            </Badge>
          </div>

          <div className="max-h-64 overflow-y-auto rounded border border-border">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-border bg-slate-50 text-[11px] uppercase text-foreground-muted">
                <tr>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2 text-right">%</th>
                  <th className="w-28 px-3 py-2 text-right">Seats</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {editRows
                  .filter((r) => r.seatType === 'REGULAR')
                  .map((r) => (
                    <tr key={r.key}>
                      <td className="px-3 py-1.5 font-medium">
                        {r.poolName}{' '}
                        <span className="font-mono text-[10px] text-foreground-muted">
                          ({r.categoryCode})
                        </span>
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono text-foreground-muted">
                        {r.percentageApplied !== null ? `${r.percentageApplied}%` : '—'}
                      </td>
                      <td className="px-3 py-1 text-right">
                        <input
                          type="number"
                          min={0}
                          value={r.allocatedSeatCount}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setEditRows((prev) =>
                              prev.map((row) =>
                                row.key === r.key ? { ...row, allocatedSeatCount: val } : row,
                              ),
                            );
                          }}
                          className="h-7 w-20 rounded border border-border px-2 text-right font-mono text-xs font-semibold"
                        />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {/* Optional Additional Seats */}
          <div className="space-y-2 rounded border border-border bg-slate-50/70 p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-primary">Additional Seats (Optional)</span>
              <div className="flex gap-1.5">
                <select
                  value={addAdditionalCode}
                  onChange={(e) => setAddAdditionalCode(e.target.value)}
                  className="h-7 rounded border border-border bg-surface px-2 text-xs"
                >
                  <option value="">Add quota...</option>
                  {ADDITIONAL_OPTIONS.map((a) => (
                    <option key={a.categoryCode} value={a.categoryCode}>
                      {a.poolName}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!addAdditionalCode}
                  onClick={() => {
                    const found = ADDITIONAL_OPTIONS.find(
                      (a) => a.categoryCode === addAdditionalCode,
                    );
                    if (!found) return;
                    setEditRows((prev) => [
                      ...prev,
                      {
                        key: `${found.poolCode}-${Date.now()}`,
                        categoryCode: found.categoryCode,
                        poolCode: found.poolCode,
                        poolName: found.poolName,
                        seatType: 'ADDITIONAL',
                        percentageApplied: null,
                        allocatedSeatCount: 1,
                      },
                    ]);
                    setAddAdditionalCode('');
                  }}
                >
                  <Plus className="h-3 w-3" /> Add
                </Button>
              </div>
            </div>
            {editRows
              .filter((r) => r.seatType === 'ADDITIONAL')
              .map((r) => (
                <div
                  key={r.key}
                  className="flex items-center justify-between rounded border border-border bg-white px-2.5 py-1"
                >
                  <span>{r.poolName}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      value={r.allocatedSeatCount}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setEditRows((prev) =>
                          prev.map((row) =>
                            row.key === r.key ? { ...row, allocatedSeatCount: val } : row,
                          ),
                        );
                      }}
                      className="h-7 w-16 rounded border border-border px-2 text-right font-mono text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-status-danger"
                      onClick={() =>
                        setEditRows((prev) => prev.filter((row) => row.key !== r.key))
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" onClick={() => setEditingOffering(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!editMatched}
              loading={saveEditMutation.isPending}
              onClick={() => saveEditMutation.mutate()}
            >
              <CheckCircle2 className="h-4 w-4" />
              Save &amp; Approve
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
