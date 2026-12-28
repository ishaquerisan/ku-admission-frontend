import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calculator,
  CheckCircle2,
  FlaskConical,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { academicYearsApi } from '@/features/academic-years/api/academic-years.api';
import { coursesApi } from '@/features/courses/api/courses.api';
import { level3Api } from '@/features/education-boards/api/level3.api';
import {
  CalculationRuleSetItem,
  eligibilityIndexApi,
  EvaluationResultSnapshot,
} from '../api/eligibility-index.api';
import { extractErrorMessage } from '@/lib/utils';

function statusBadgeVariant(status: string): 'default' | 'success' | 'warning' | 'danger' | 'accent' {
  switch (status) {
    case 'PUBLISHED':
      return 'success';
    case 'APPROVED':
      return 'accent';
    case 'SUBMITTED':
    case 'TESTED':
      return 'warning';
    case 'RETIRED':
      return 'danger';
    default:
      return 'default';
  }
}

export function CalculationRuleSetsPage() {
  const queryClient = useQueryClient();
  const [selectedPublicId, setSelectedPublicId] = React.useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = React.useState(false);

  // Create form state
  const [newYearId, setNewYearId] = React.useState<string>('');
  const [newCode, setNewCode] = React.useState('FYUGP-2026-27');
  const [newName, setNewName] = React.useState('FYUGP Eligibility & Index Rules');

  // Simulator state
  const [simCourseId, setSimCourseId] = React.useState<string>('');
  const [simBoardId, setSimBoardId] = React.useState<string>('');
  const [simAttemptCount, setSimAttemptCount] = React.useState('1');
  const [simBetterment, setSimBetterment] = React.useState(false);
  const [simSubjectCode, setSimSubjectCode] = React.useState('MAT');
  const [simObtained, setSimObtained] = React.useState('80');
  const [simMax, setSimMax] = React.useState('100');
  const [simResult, setSimResult] = React.useState<EvaluationResultSnapshot | null>(null);

  const { data: ruleSets = [], isLoading } = useQuery({
    queryKey: ['calculation-rule-sets'],
    queryFn: () => eligibilityIndexApi.listRuleSets(),
  });

  const { data: yearsData } = useQuery({
    queryKey: ['academic-years', 'all'],
    queryFn: () => academicYearsApi.list({ page: 1, limit: 50 }),
  });

  const { data: coursesData } = useQuery({
    queryKey: ['courses', 'all'],
    queryFn: () => coursesApi.list({ page: 1, limit: 100 }),
  });

  const { data: boardsData } = useQuery({
    queryKey: ['education-boards', 'all'],
    queryFn: () => level3Api.listBoards({ page: 1, limit: 50 }),
  });

  const { data: selectedRuleSet } = useQuery({
    queryKey: ['calculation-rule-sets', selectedPublicId],
    queryFn: () => eligibilityIndexApi.getRuleSet(selectedPublicId!),
    enabled: Boolean(selectedPublicId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      eligibilityIndexApi.createRuleSet({
        academicYearPublicId: newYearId,
        ruleSetCode: newCode,
        name: newName,
      }),
    onSuccess: (created) => {
      toast.success('Draft calculation rule set created');
      setShowCreateForm(false);
      setSelectedPublicId(created.publicId);
      queryClient.invalidateQueries({ queryKey: ['calculation-rule-sets'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const simulateMutation = useMutation({
    mutationFn: () =>
      eligibilityIndexApi.simulateRuleSet(selectedPublicId!, {
        coursePublicId: simCourseId,
        boardPublicId: simBoardId,
        resultStatus: 'PASSED',
        attemptCount: Number(simAttemptCount) || 1,
        isBettermentExam: simBetterment,
        subjectMarks: [
          {
            subjectCode: simSubjectCode.trim().toUpperCase(),
            subjectName: simSubjectCode.trim().toUpperCase(),
            maximumMarks: Number(simMax) || 100,
            obtainedMarks: Number(simObtained) || 0,
          },
          {
            subjectCode: 'ENG',
            subjectName: 'English',
            maximumMarks: Number(simMax) || 100,
            obtainedMarks: Math.min(Number(simMax) || 100, 80),
          },
        ],
      }),
    onSuccess: (res) => {
      setSimResult(res);
      toast.success('Simulation completed (preview only)');
      queryClient.invalidateQueries({ queryKey: ['calculation-rule-sets'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const lifecycleMutation = useMutation({
    mutationFn: async (action: 'submit' | 'approve' | 'publish') => {
      if (!selectedPublicId) throw new Error('Select a rule set first');
      if (action === 'submit') return eligibilityIndexApi.submitRuleSet(selectedPublicId);
      if (action === 'approve') return eligibilityIndexApi.approveRuleSet(selectedPublicId);
      return eligibilityIndexApi.publishRuleSet(selectedPublicId);
    },
    onSuccess: (_, action) => {
      toast.success(`Rule set ${action}ed successfully`);
      queryClient.invalidateQueries({ queryKey: ['calculation-rule-sets'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const years = yearsData?.items ?? [];
  const courses = coursesData?.items ?? [];
  const boards = boardsData?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Eligibility & Index Calculation Rules"
        description="Configure academic-year-specific, versioned eligibility rules, board normalization, programme index formulas, weightage bonuses, and attempt deductions."
        actions={
          <Button onClick={() => setShowCreateForm((v) => !v)}>
            <Plus className="mr-2 h-4 w-4" />
            New Rule Set
          </Button>
        }
      />

      {showCreateForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Create Draft Calculation Rule Set</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-muted">Academic Year</label>
              <Select value={newYearId} onChange={(e) => setNewYearId(e.target.value)}>
                <option value="">Select year...</option>
                {years.map((y) => (
                  <option key={y.publicId} value={y.publicId}>
                    {y.name} ({y.code})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-muted">Rule Set Code</label>
              <Input value={newCode} onChange={(e) => setNewCode(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-muted">Rule Set Name</label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} />
            </div>
            <div className="flex items-end">
              <Button
                className="w-full"
                disabled={!newYearId || !newCode || createMutation.isPending}
                onClick={() => createMutation.mutate()}
              >
                Create Draft
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Rule Sets List */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Versioned Rule Sets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? (
              <p className="text-sm text-foreground-muted">Loading rule sets...</p>
            ) : ruleSets.length === 0 ? (
              <p className="text-sm text-foreground-muted">
                No calculation rule sets configured yet. Create a draft rule set to begin.
              </p>
            ) : (
              ruleSets.map((rs: CalculationRuleSetItem) => (
                <button
                  key={rs.publicId}
                  type="button"
                  onClick={() => {
                    setSelectedPublicId(rs.publicId);
                    setSimResult(null);
                  }}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    selectedPublicId === rs.publicId
                      ? 'border-accent bg-accent/5'
                      : 'border-border hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-primary">
                      {rs.ruleSetCode} (v{rs.versionNumber})
                    </span>
                    <Badge variant={statusBadgeVariant(rs.status)}>{rs.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm font-medium text-foreground">{rs.name}</p>
                  <p className="mt-0.5 text-xs text-foreground-muted">
                    AY: {rs.academicYear?.name ?? rs.academicYearId} • Rounding: {rs.roundingMode} (
                    {rs.precisionScale} dp)
                  </p>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* Rule Set Details & Simulator */}
        <div className="space-y-6 lg:col-span-7">
          {!selectedRuleSet ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Calculator className="h-10 w-10 text-foreground-muted" />
                <p className="mt-3 text-sm font-medium text-foreground">
                  Select a calculation rule set to inspect rules, simulate, or publish
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-base">
                      {selectedRuleSet.name} (v{selectedRuleSet.versionNumber})
                    </CardTitle>
                    <p className="text-xs text-foreground-muted">
                      Status: <strong>{selectedRuleSet.status}</strong> • Published rule sets are
                      immutable.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(selectedRuleSet.status === 'DRAFT' || selectedRuleSet.status === 'TESTED') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => lifecycleMutation.mutate('submit')}
                        disabled={lifecycleMutation.isPending}
                      >
                        <Send className="mr-1.5 h-3.5 w-3.5" />
                        Submit
                      </Button>
                    )}
                    {selectedRuleSet.status === 'SUBMITTED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => lifecycleMutation.mutate('approve')}
                        disabled={lifecycleMutation.isPending}
                      >
                        <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                        Approve
                      </Button>
                    )}
                    {selectedRuleSet.status === 'APPROVED' && (
                      <Button
                        size="sm"
                        onClick={() => lifecycleMutation.mutate('publish')}
                        disabled={lifecycleMutation.isPending}
                      >
                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                        Publish
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-4">
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-foreground-muted">Eligibility Rules</p>
                    <p className="text-xl font-semibold text-primary">
                      {selectedRuleSet.eligibilityRules?.length ?? 0}
                    </p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-foreground-muted">Board Rules</p>
                    <p className="text-xl font-semibold text-primary">
                      {selectedRuleSet.boardRules?.length ?? 0}
                    </p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-foreground-muted">Index Formulas</p>
                    <p className="text-xl font-semibold text-primary">
                      {selectedRuleSet.indexRules?.length ?? 0}
                    </p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-foreground-muted">Weightage Rules</p>
                    <p className="text-xl font-semibold text-primary">
                      {selectedRuleSet.weightageRules?.length ?? 0}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Rule Simulator */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FlaskConical className="h-4 w-4 text-accent" />
                    Interactive Rule Simulator (Dry-Run Preview)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground-muted">Programme / Course</label>
                      <Select value={simCourseId} onChange={(e) => setSimCourseId(e.target.value)}>
                        <option value="">Select course...</option>
                        {courses.map((c) => (
                          <option key={c.publicId} value={c.publicId}>
                            {c.programmeCode} — {c.programmeName}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground-muted">Education Board</label>
                      <Select value={simBoardId} onChange={(e) => setSimBoardId(e.target.value)}>
                        <option value="">Select board...</option>
                        {boards.map((b) => (
                          <option key={b.publicId} value={b.publicId}>
                            {b.boardCode} — {b.boardName}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground-muted">Sample Concerned Subject Code</label>
                      <Input
                        value={simSubjectCode}
                        onChange={(e) => setSimSubjectCode(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-foreground-muted">Obtained</label>
                        <Input
                          type="number"
                          value={simObtained}
                          onChange={(e) => setSimObtained(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-foreground-muted">Max</label>
                        <Input
                          type="number"
                          value={simMax}
                          onChange={(e) => setSimMax(e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground-muted">Attempt Count</label>
                      <Input
                        type="number"
                        min={1}
                        value={simAttemptCount}
                        onChange={(e) => setSimAttemptCount(e.target.value)}
                      />
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={simBetterment}
                          onChange={(e) => setSimBetterment(e.target.checked)}
                        />
                        Betterment / Improvement Exam
                      </label>
                    </div>
                  </div>

                  <Button
                    disabled={!simCourseId || !simBoardId || simulateMutation.isPending}
                    onClick={() => simulateMutation.mutate()}
                  >
                    Run Simulation
                  </Button>

                  {simResult && (
                    <div className="rounded-lg border border-border bg-slate-50 p-4 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="accent">PREVIEW</Badge>
                        <Badge
                          variant={
                            simResult.eligibilityStatus === 'ELIGIBLE' ? 'success' : 'danger'
                          }
                        >
                          {simResult.eligibilityStatus}
                        </Badge>
                        <span className="text-sm font-semibold text-primary">
                          Final Ranking Mark: {simResult.finalRankingMark ?? 'N/A'}
                        </span>
                      </div>
                      {simResult.errorMessageSafe && (
                        <p className="text-xs text-status-danger">{simResult.errorMessageSafe}</p>
                      )}
                      <div className="grid gap-2 text-xs sm:grid-cols-3">
                        <div>Base Index: {simResult.baseIndexMark ?? '—'}</div>
                        <div>Weightage: +{simResult.totalWeightage}</div>
                        <div>Attempt Deduction: -{simResult.attemptDeduction}</div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
