import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calculator, Eye, Filter, Play, RefreshCw, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { academicYearsApi } from '@/features/academic-years/api/academic-years.api';
import { coursesApi } from '@/features/courses/api/courses.api';
import { collegesApi } from '@/features/colleges/api/colleges.api';
import {
  CourseEvaluationRecord,
  eligibilityIndexApi,
} from '../api/eligibility-index.api';
import { courseIndexRulesApi } from '../api/course-index-rules.api';
import { extractErrorMessage } from '@/lib/utils';

function eligibilityBadge(status: string): 'success' | 'danger' | 'warning' | 'default' {
  if (status === 'ELIGIBLE') return 'success';
  if (status === 'NOT_ELIGIBLE') return 'danger';
  if (status === 'CONDITIONALLY_ELIGIBLE' || status === 'REQUIRES_REVIEW') return 'warning';
  return 'default';
}

export function CourseEvaluationsPage() {
  const queryClient = useQueryClient();
  const [academicYearId, setAcademicYearId] = React.useState<string>('');
  const [courseId, setCourseId] = React.useState<string>('');
  const [collegeId, setCollegeId] = React.useState<string>('');
  const [selectedEval, setSelectedEval] = React.useState<CourseEvaluationRecord | null>(null);

  // Table filtration (College-wise, Course-wise, Search, Pagination)
  const [filterCollegeId, setFilterCollegeId] = React.useState<string>('');
  const [filterCourseId, setFilterCourseId] = React.useState<string>('');
  const [searchText, setSearchText] = React.useState<string>('');
  const [evalPage, setEvalPage] = React.useState<number>(1);
  const [showAllBatches, setShowAllBatches] = React.useState<boolean>(false);

  // Global 3-Step Index Calculation Parameters
  const [normalizeOtherBoardsTo1200, setNormalizeOtherBoardsTo1200] = React.useState(true);
  const [activityBonusMarks, setActivityBonusMarks] = React.useState('15');
  const [exServicemenBonusMarks, setExServicemenBonusMarks] = React.useState('15');
  const [locationBonusMarks, setLocationBonusMarks] = React.useState('15');
  const [deductionPerAttempt, setDeductionPerAttempt] = React.useState('10');
  const [maximumAttemptDeduction, setMaximumAttemptDeduction] = React.useState('25');
  const [excludeBetterment, setExcludeBetterment] = React.useState(true);

  const { data: yearsData } = useQuery({
    queryKey: ['academic-years', 'all'],
    queryFn: () => academicYearsApi.list({ page: 1, limit: 50 }),
  });

  const { data: coursesData } = useQuery({
    queryKey: ['courses', 'all'],
    queryFn: () => coursesApi.list({ page: 1, limit: 100 }),
  });

  const { data: collegesData } = useQuery({
    queryKey: ['colleges', 'all'],
    queryFn: () => collegesApi.list({ page: 1, limit: 100 }),
  });

  React.useEffect(() => {
    if (!academicYearId && yearsData?.items?.length) {
      const activeYear =
        yearsData.items.find((y) => y.status === 'ACTIVE') ?? yearsData.items[0];
      if (activeYear) setAcademicYearId(activeYear.publicId);
    }
  }, [academicYearId, yearsData]);

  const { data: evalsPage, isLoading } = useQuery({
    queryKey: [
      'course-evaluations',
      academicYearId,
      filterCourseId,
      filterCollegeId,
      searchText,
      evalPage,
    ],
    queryFn: () =>
      eligibilityIndexApi.listEvaluations({
        page: evalPage,
        limit: 25,
        academicYearPublicId: academicYearId || undefined,
        coursePublicId: filterCourseId || undefined,
        collegePublicId: filterCollegeId || undefined,
        search: searchText.trim() || undefined,
      }),
  });

  const { data: batches = [] } = useQuery({
    queryKey: ['calculation-batches'],
    queryFn: () => eligibilityIndexApi.listBatches(),
  });

  const generateThreeStepMutation = useMutation({
    mutationFn: (overrideAllCourses?: boolean) =>
      courseIndexRulesApi.generateThreeStepBatch({
        academicYearPublicId: academicYearId,
        coursePublicId: overrideAllCourses ? undefined : courseId || undefined,
        collegePublicId: collegeId || undefined,
        normalizeOtherBoardsTo1200,
        activityBonusMarks: Number(activityBonusMarks) || 0,
        exServicemenBonusMarks: Number(exServicemenBonusMarks) || 0,
        locationBonusMarks: Number(locationBonusMarks) || 0,
        deductionPerAttempt: Number(deductionPerAttempt) || 0,
        maximumAttemptDeduction: Number(maximumAttemptDeduction) || 0,
        excludeBetterment,
      }),
    onSuccess: (batch) => {
      const courseLabel =
        batch.coursesProcessed && batch.coursesProcessed > 1
          ? ` across ${batch.coursesProcessed} courses`
          : '';
      toast.success(
        `3-Step Index Generation ${batch.status}${courseLabel}: ${batch.successCount} calculated, ${batch.reviewCount} skipped/review, ${batch.failedCount} failed.`,
      );
      queryClient.invalidateQueries({ queryKey: ['course-evaluations'] });
      queryClient.invalidateQueries({ queryKey: ['calculation-batches'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const recalcMutation = useMutation({
    mutationFn: (publicId: string) =>
      eligibilityIndexApi.recalculateEvaluation(publicId, 'Administrative recalculation'),
    onSuccess: (updated) => {
      toast.success('Evaluation recalculated (prior record superseded)');
      setSelectedEval(updated);
      queryClient.invalidateQueries({ queryKey: ['course-evaluations'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const years = yearsData?.items ?? [];
  const courses = coursesData?.items ?? [];
  const colleges = collegesData?.items ?? [];
  const rows = evalsPage?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Index Mark Generation & Course Evaluations"
        description="Generate 3-step Final Index Marks (Step 1: Course Rule + Board Normalization, Step 2: + Global Weightage & College Location Bonus, Step 3: − Attempt Deduction). All 3 steps are stored separately while the Final Index Mark is used downstream."
      />

      {/* 3-Step Index Generator */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Calculator className="h-4 w-4 text-primary" />
            Convert Provisional Index Marks to Official (Applied Options Only)
          </CardTitle>
          <p className="text-xs text-foreground-muted">
            Calculates and converts only each student&apos;s applied options (1–20 selected college-courses) from Provisional to Official index marks. Unapplied courses are never calculated.
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-muted">
                Academic Year *
              </label>
              <Select value={academicYearId} onChange={(e) => setAcademicYearId(e.target.value)}>
                <option value="">Select Academic Year...</option>
                {years.map((y) => (
                  <option key={y.publicId} value={y.publicId}>
                    {y.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-muted">
                Programme / Course (Optional — leave All for One-Click All Courses)
              </label>
              <Select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                <option value="">All Courses (Generate All Programmes)</option>
                {courses.map((c) => (
                  <option key={c.publicId} value={c.publicId}>
                    {c.programmeCode} — {c.programmeName}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-muted">
                College (Optional — for Taluk/District Weightage)
              </label>
              <Select value={collegeId} onChange={(e) => setCollegeId(e.target.value)}>
                <option value="">All Colleges (No location weightage)</option>
                {colleges.map((col) => (
                  <option key={col.publicId} value={col.publicId}>
                    {col.name} ({col.district}
                    {col.taluk ? ` / ${col.taluk}` : ''})
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Global Rules Configuration */}
          <div className="grid gap-4 rounded-lg border border-border bg-slate-50/70 p-4 md:grid-cols-3">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Step 1 — Course Rule &amp; Board
              </p>
              <label className="flex items-start gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={normalizeOtherBoardsTo1200}
                  onChange={(e) => setNormalizeOtherBoardsTo1200(e.target.checked)}
                />
                Normalize non-1200 boards (e.g. CBSE/CISCE) to 1200 before applying the active Common Course Index Rule
              </label>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Step 2 — Global Weightage (+)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <Input
                  label="NSS/NCC"
                  type="number"
                  min={0}
                  value={activityBonusMarks}
                  onChange={(e) => setActivityBonusMarks(e.target.value)}
                />
                <Input
                  label="Ex-Serv."
                  type="number"
                  min={0}
                  value={exServicemenBonusMarks}
                  onChange={(e) => setExServicemenBonusMarks(e.target.value)}
                />
                <Input
                  label="Location"
                  type="number"
                  min={0}
                  value={locationBonusMarks}
                  onChange={(e) => setLocationBonusMarks(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Step 3 — Attempt Deduction (−)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Per Attempt"
                  type="number"
                  min={0}
                  value={deductionPerAttempt}
                  onChange={(e) => setDeductionPerAttempt(e.target.value)}
                />
                <Input
                  label="Max Cap"
                  type="number"
                  min={0}
                  value={maximumAttemptDeduction}
                  onChange={(e) => setMaximumAttemptDeduction(e.target.value)}
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={excludeBetterment}
                  onChange={(e) => setExcludeBetterment(e.target.checked)}
                />
                Exclude betterment / improvement exam
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {courseId && (
              <Button
                variant="outline"
                disabled={!academicYearId}
                loading={generateThreeStepMutation.isPending}
                onClick={() => generateThreeStepMutation.mutate(true)}
              >
                <Play className="mr-2 h-4 w-4" />
                Convert All Applied Options to Official
              </Button>
            )}
            <Button
              disabled={!academicYearId}
              loading={generateThreeStepMutation.isPending}
              onClick={() => generateThreeStepMutation.mutate(false)}
            >
              <Play className="mr-2 h-4 w-4" />
              {courseId
                ? 'Convert Selected Course (Applied Only)'
                : 'Convert Provisional to Official (Applied Options Only)'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Evaluations Table with College-wise & Course-wise Filtration */}
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Filter className="h-4 w-4 text-primary" />
              Generated Course Index Marks ({evalsPage?.meta?.totalItems ?? rows.length})
            </CardTitle>
            {(filterCollegeId || filterCourseId || searchText) && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setFilterCollegeId('');
                  setFilterCourseId('');
                  setSearchText('');
                  setEvalPage(1);
                }}
              >
                <X className="mr-1 h-3.5 w-3.5" />
                Clear Filters
              </Button>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-muted">
                Filter by College (College-wise)
              </label>
              <Select
                value={filterCollegeId}
                onChange={(e) => {
                  setFilterCollegeId(e.target.value);
                  setEvalPage(1);
                }}
              >
                <option value="">All Colleges</option>
                {colleges.map((col) => (
                  <option key={col.publicId} value={col.publicId}>
                    {col.name} ({col.collegeCode})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-muted">
                Filter by Programme / Course (Course-wise)
              </label>
              <Select
                value={filterCourseId}
                onChange={(e) => {
                  setFilterCourseId(e.target.value);
                  setEvalPage(1);
                }}
              >
                <option value="">All Courses</option>
                {courses.map((c) => (
                  <option key={c.publicId} value={c.publicId}>
                    {c.programmeCode} — {c.programmeName}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-muted">
                Search Application / Student
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => {
                    setSearchText(e.target.value);
                    setEvalPage(1);
                  }}
                  placeholder="Application no. or student name..."
                  className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {isLoading ? (
            <p className="text-sm text-foreground-muted">Loading evaluations...</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-foreground-muted">
              No generated index marks found for the selected filters. Select an Academic Year above
              and click <strong>Generate All Courses Index Marks (One Click)</strong> or choose a
              specific programme.
            </p>
          ) : (
            <>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-foreground-muted">
                  <tr>
                    <th className="py-2 pr-4">Application</th>
                    <th className="py-2 pr-4">Student</th>
                    <th className="py-2 pr-4">Programme</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Step 1: Course Index</th>
                    <th className="py-2 pr-4">Step 2: + Bonus</th>
                    <th className="py-2 pr-4">Step 3: − Attempts</th>
                    <th className="py-2 pr-4">Final Index Mark</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((ev) => (
                    <tr key={ev.publicId} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-mono text-xs">
                        {ev.application?.applicationNumber ?? '—'}
                      </td>
                      <td className="py-2.5 pr-4 font-medium">
                        {ev.application?.studentProfile?.fullName ?? '—'}
                      </td>
                      <td className="py-2.5 pr-4">
                        {ev.course?.programmeCode} — {ev.course?.programmeName}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={eligibilityBadge(ev.eligibilityStatus)}>
                          {ev.eligibilityStatus}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-4 font-mono">
                        {ev.baseIndexMark !== null ? ev.baseIndexMark : '—'}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-status-success">
                        +{ev.totalWeightage}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-status-danger">
                        −{ev.attemptDeduction}
                      </td>
                      <td className="py-2.5 pr-4 font-mono font-bold text-primary">
                        {ev.finalRankingMark !== null ? ev.finalRankingMark : '—'}
                      </td>
                      <td className="py-2.5 text-right space-x-2">
                        <Button size="sm" variant="outline" onClick={() => setSelectedEval(ev)}>
                          <Eye className="mr-1 h-3.5 w-3.5" />
                          Breakdown
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={recalcMutation.isPending}
                          onClick={() => recalcMutation.mutate(ev.publicId)}
                        >
                          <RefreshCw className="mr-1 h-3.5 w-3.5" />
                          Recalc
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {evalsPage?.meta && (
                <div className="mt-3">
                  <Pagination meta={evalsPage.meta} onPageChange={setEvalPage} />
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Detailed 3-Step Breakdown Inspection Card */}
      {selectedEval && (
        <Card className="border-accent">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">
                3-Step Index Breakdown — {selectedEval.application?.applicationNumber} (
                {selectedEval.course?.programmeName})
              </CardTitle>
              <p className="text-xs text-foreground-muted">
                Rule Version: v{selectedEval.ruleVersion} • Mode: {selectedEval.evaluationMode}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setSelectedEval(null)}>
              Close
            </Button>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase text-foreground-muted">
                Step 1 — Course Rule Index ({selectedEval.baseIndexMark ?? '—'})
              </h4>
              <ul className="space-y-1.5 text-xs">
                {(selectedEval.resultSnapshot?.indexBreakdown ?? []).map((comp, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between rounded border border-border p-2"
                  >
                    <div>
                      <p className="font-medium">{comp.label}</p>
                      <p className="font-mono text-[11px] text-foreground-muted">{comp.formula}</p>
                    </div>
                    <span className="font-mono font-semibold">{comp.value}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase text-foreground-muted">
                Step 2 — Global Weightage (+{selectedEval.totalWeightage})
              </h4>
              {(selectedEval.resultSnapshot?.weightageBreakdown ?? []).length === 0 ? (
                <p className="rounded border border-border p-2.5 text-xs text-foreground-muted">
                  No weightage or location bonuses applied.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {(selectedEval.resultSnapshot?.weightageBreakdown ?? []).map((w, i) => (
                    <li key={i} className="rounded border border-border p-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{w.name}</span>
                        <Badge variant={w.status === 'APPLIED' ? 'success' : 'warning'}>
                          {w.status === 'APPLIED' ? `+${w.appliedMarks}` : w.status}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-foreground-muted">{w.reason}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase text-foreground-muted">
                Step 3 — Attempt Deduction (−{selectedEval.attemptDeduction}) &amp; Final
              </h4>
              <div className="rounded border border-border bg-slate-50 p-3 text-xs space-y-1.5">
                <p>
                  <strong>Attempts:</strong>{' '}
                  {selectedEval.resultSnapshot?.attemptBreakdown?.attemptCount ?? 1}
                </p>
                <p className="text-foreground-muted">
                  {selectedEval.resultSnapshot?.attemptBreakdown?.explanation ??
                    'No attempt deduction.'}
                </p>
                <div className="mt-2 border-t border-border pt-2 space-y-1">
                  <p>Step 1 (Course Index): {selectedEval.baseIndexMark ?? '—'}</p>
                  <p>Step 2 (Weightage): +{selectedEval.totalWeightage}</p>
                  <p>Step 3 (Attempt Deduction): −{selectedEval.attemptDeduction}</p>
                  <p className="pt-1 text-sm font-bold text-primary">
                    Final Index Mark: {selectedEval.finalRankingMark ?? '—'}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Batches */}
      {batches.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">
              Recent Index Generation Runs ({batches.length})
            </CardTitle>
            {batches.length > 5 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowAllBatches((prev) => !prev)}
              >
                {showAllBatches
                  ? 'Show Less (Top 5)'
                  : `View All Batches (${batches.length})`}
              </Button>
            )}
          </CardHeader>
          <CardContent
            className={`space-y-2 text-xs ${showAllBatches ? 'max-h-[480px] overflow-y-auto' : ''}`}
          >
            {(showAllBatches ? batches : batches.slice(0, 5)).map((b) => (
              <div
                key={b.publicId}
                className="space-y-1.5 rounded border border-border p-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-medium">
                      {b.course?.programmeCode} — {b.course?.programmeName}
                    </span>{' '}
                    <span className="text-foreground-muted">({b.academicYear?.name})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        b.status === 'COMPLETED'
                          ? 'success'
                          : b.status === 'FAILED'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {b.status}
                    </Badge>
                    <span>
                      Total: {b.totalCount} | Calculated: {b.successCount} | Review: {b.reviewCount} |
                      Failed: {b.failedCount}
                    </span>
                  </div>
                </div>
                {b.failureSummary && (
                  <pre className="max-h-28 overflow-y-auto whitespace-pre-wrap rounded bg-red-50 p-2 font-mono text-[11px] text-red-800">
                    {b.failureSummary}
                  </pre>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
