import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  Plus,
  PowerOff,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { coursesApi } from '@/features/courses/api/courses.api';
import { level3Api } from '@/features/education-boards/api/level3.api';
import {
  CourseEligibilityRuleItem,
  courseEligibilityRulesApi,
  EligibilityConditionOperator,
  EligibilityConditionType,
} from '../api/course-eligibility-rules.api';
import { extractErrorMessage } from '@/lib/utils';

interface DraftCondition {
  key: string;
  conditionGroup: number;
  conditionType: EligibilityConditionType;
  operator: EligibilityConditionOperator;
  subjectPublicId: string;
  expectedValue: string;
  templateCode: string;
  customBasePct: string;
  customSubjectCodes: string;
  status: 'ACTIVE' | 'INACTIVE';
}

function makeEmptyCondition(groupNum: number): DraftCondition {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    conditionGroup: groupNum,
    conditionType: 'SUBJECT_EXISTS',
    operator: 'EXISTS',
    subjectPublicId: '',
    expectedValue: '',
    templateCode: 'MIN_AGGREGATE_WITH_CATEGORY_RELAXATION',
    customBasePct: '50',
    customSubjectCodes: '',
    status: 'ACTIVE',
  };
}

export function CourseEligibilityRulesPage() {
  const queryClient = useQueryClient();
  const [selectedRulePublicId, setSelectedRulePublicId] = React.useState<string | null>(null);
  const [ruleSearch, setRuleSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'ALL' | 'ACTIVE' | 'DRAFT' | 'INACTIVE'>('ALL');

  // Editor state
  const [coursePublicId, setCoursePublicId] = React.useState('');
  const [ruleName, setRuleName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [conditions, setConditions] = React.useState<DraftCondition[]>([makeEmptyCondition(1)]);

  const conditionMetaQuery = useQuery({
    queryKey: ['eligibility-rules', 'condition-types'],
    queryFn: courseEligibilityRulesApi.getConditionTypes,
  });

  const rulesQuery = useQuery({
    queryKey: ['eligibility-rules'],
    queryFn: () => courseEligibilityRulesApi.listRules(),
  });

  const coursesQuery = useQuery({
    queryKey: ['courses', 'all'],
    queryFn: () => coursesApi.list({ page: 1, limit: 100 }),
  });

  const boardsQuery = useQuery({
    queryKey: ['education-boards', 'all'],
    queryFn: () => level3Api.listBoards({ page: 1, limit: 100 }),
  });

  const streamsQuery = useQuery({
    queryKey: ['academic-streams'],
    queryFn: level3Api.listStreams,
  });

  const subjectsQuery = useQuery({
    queryKey: ['academic-subjects', 'all'],
    queryFn: () => level3Api.listSubjects({ page: 1, limit: 100 }),
  });

  const selectedCourseDetailQuery = useQuery({
    queryKey: ['courses', 'detail', coursePublicId],
    queryFn: () => coursesApi.getById(coursePublicId),
    enabled: Boolean(coursePublicId),
  });

  const loadRuleIntoEditor = (rule: CourseEligibilityRuleItem) => {
    setSelectedRulePublicId(rule.publicId);
    setCoursePublicId(rule.course?.publicId || '');
    setRuleName(rule.ruleName);
    setDescription(rule.description || '');
    const mapped: DraftCondition[] = (rule.conditions || []).map((c, idx) => ({
      key: c.publicId || `${idx}-${c.conditionGroup}`,
      conditionGroup: c.conditionGroup,
      conditionType: c.conditionType,
      operator: c.operator,
      subjectPublicId: c.subject?.publicId || c.subjectPublicId || '',
      expectedValue: c.expectedValue || '',
      templateCode: String(c.configuration?.templateCode || 'MIN_AGGREGATE_WITH_CATEGORY_RELAXATION'),
      customBasePct: String(c.configuration?.basePercentage ?? c.configuration?.minimumPercentage ?? '50'),
      customSubjectCodes: Array.isArray(c.configuration?.subjectCodes)
        ? (c.configuration.subjectCodes as string[]).join(', ')
        : Array.isArray(c.configuration?.acceptedQualifications)
          ? (c.configuration.acceptedQualifications as string[]).join(', ')
          : '',
      status: c.status,
    }));
    setConditions(mapped.length > 0 ? mapped : [makeEmptyCondition(1)]);
  };

  const resetForNewRule = () => {
    setSelectedRulePublicId(null);
    setCoursePublicId('');
    setRuleName('');
    setDescription('');
    setConditions([makeEmptyCondition(1)]);
  };

  const buildConditionPayload = () =>
    conditions.map((c, index) => {
      let configuration: Record<string, unknown> | null = null;
      if (c.conditionType === 'BOARD' && c.expectedValue) {
        configuration = {
          boardCodes: c.expectedValue.split(',').map((s) => s.trim()).filter(Boolean),
        };
      } else if (c.conditionType === 'STREAM' && c.expectedValue) {
        configuration = {
          streamCodes: c.expectedValue.split(',').map((s) => s.trim()).filter(Boolean),
        };
      } else if (c.conditionType === 'SUBJECT_COMBINATION' && c.expectedValue) {
        configuration = {
          subjectCodes: c.expectedValue.split(',').map((s) => s.trim()).filter(Boolean),
        };
      } else if (c.conditionType === 'CUSTOM') {
        if (c.templateCode === 'MIN_AGGREGATE_WITH_CATEGORY_RELAXATION') {
          configuration = {
            templateCode: c.templateCode,
            basePercentage: Number(c.customBasePct) || 50,
            relaxations: [
              { claimCode: 'SEBC', percentageRelaxation: 5 },
              { claimCode: 'SC', passMinimumOnly: true },
              { claimCode: 'ST', passMinimumOnly: true },
            ],
          };
        } else if (c.templateCode === 'SUBJECT_ANY_OF_WITH_MIN_PERCENTAGE') {
          configuration = {
            templateCode: c.templateCode,
            subjectCodes: c.customSubjectCodes.split(',').map((s) => s.trim()).filter(Boolean),
            minimumPercentage: Number(c.customBasePct) || 50,
          };
        } else {
          configuration = {
            templateCode: c.templateCode,
            acceptedQualifications: c.customSubjectCodes
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          };
        }
      }

      return {
        conditionGroup: c.conditionGroup,
        conditionType: c.conditionType,
        operator: c.operator,
        subjectPublicId: c.subjectPublicId || null,
        expectedValue: c.expectedValue || null,
        configuration,
        sequence: index + 1,
        status: c.status,
      };
    });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const condPayload = buildConditionPayload();
      if (selectedRulePublicId) {
        return courseEligibilityRulesApi.updateRule(selectedRulePublicId, {
          ruleName,
          description: description || null,
          conditions: condPayload,
        });
      }
      return courseEligibilityRulesApi.createRule({
        coursePublicId,
        ruleName,
        description: description || null,
        conditions: condPayload,
      });
    },
    onSuccess: (saved) => {
      toast.success(selectedRulePublicId ? 'Eligibility rule updated.' : 'Draft eligibility rule created.');
      loadRuleIntoEditor(saved);
      queryClient.invalidateQueries({ queryKey: ['eligibility-rules'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const activateMutation = useMutation({
    mutationFn: (publicId: string) => courseEligibilityRulesApi.activateRule(publicId),
    onSuccess: (updated) => {
      toast.success('Eligibility rule activated for student lookup.');
      loadRuleIntoEditor(updated);
      queryClient.invalidateQueries({ queryKey: ['eligibility-rules'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const deactivateMutation = useMutation({
    mutationFn: (publicId: string) => courseEligibilityRulesApi.deactivateRule(publicId),
    onSuccess: (updated) => {
      toast.success('Eligibility rule deactivated.');
      loadRuleIntoEditor(updated);
      queryClient.invalidateQueries({ queryKey: ['eligibility-rules'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const courses = coursesQuery.data?.items || [];
  const boards = boardsQuery.data?.items || [];
  const streams = streamsQuery.data || [];
  const subjects = subjectsQuery.data?.items || [];
  const conditionTypes = conditionMetaQuery.data?.conditionTypes || [];
  const customTemplates = conditionMetaQuery.data?.customTemplates || [];
  const rules = React.useMemo(() => rulesQuery.data || [], [rulesQuery.data]);

  const activeRuleObj = rules.find((r) => r.publicId === selectedRulePublicId) || null;
  const selectedCourse =
    selectedCourseDetailQuery.data ||
    courses.find((c) => c.publicId === coursePublicId) ||
    null;

  const filteredRules = React.useMemo(() => {
    const q = ruleSearch.trim().toLowerCase();
    return rules.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (!q) return true;
      const code = r.course?.programmeCode?.toLowerCase() || '';
      const name = r.course?.programmeName?.toLowerCase() || '';
      const rName = r.ruleName?.toLowerCase() || '';
      return code.includes(q) || name.includes(q) || rName.includes(q);
    });
  }, [rules, ruleSearch, statusFilter]);

  const statusCounts = React.useMemo(() => {
    return rules.reduce(
      (acc, r) => {
        acc[r.status] = (acc[r.status] || 0) + 1;
        return acc;
      },
      { ACTIVE: 0, DRAFT: 0, INACTIVE: 0 } as Record<'ACTIVE' | 'DRAFT' | 'INACTIVE', number>,
    );
  }, [rules]);

  const distinctGroups = Array.from(new Set(conditions.map((c) => c.conditionGroup))).sort(
    (a, b) => a - b,
  );

  const updateCond = (key: string, patch: Partial<DraftCondition>) => {
    setConditions((prev) => prev.map((c) => (c.key === key ? { ...c, ...patch } : c)));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Configurable Course Eligibility Rules"
        description="Define pre-application course eligibility rules using AND conditions within groups and OR across alternative groups. Only ACTIVE rules are used when students search for eligible courses."
        actions={
          <Button onClick={resetForNewRule}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Eligibility Rule
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left column: Scrollable Configured Rules List */}
        <Card className="flex flex-col max-h-[70vh] lg:col-span-4 lg:sticky lg:top-6 lg:h-[calc(100vh-11rem)] lg:max-h-[calc(100vh-11rem)]">
          <CardHeader className="shrink-0 space-y-3 pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">
                Configured Rules ({rules.length})
              </CardTitle>
              {(ruleSearch.trim() || statusFilter !== 'ALL') && (
                <span className="text-xs text-foreground-muted">
                  Showing {filteredRules.length}
                </span>
              )}
            </div>

            {/* Search input */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground-muted" />
              <input
                type="text"
                value={ruleSearch}
                onChange={(e) => setRuleSearch(e.target.value)}
                placeholder="Search course code, name, or rule..."
                className="h-8 w-full rounded-md border border-border bg-surface pl-8 pr-7 text-xs text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              {ruleSearch && (
                <button
                  type="button"
                  onClick={() => setRuleSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Status filter pills */}
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'ACTIVE', 'DRAFT', 'INACTIVE'] as const).map((status) => {
                const count = status === 'ALL' ? rules.length : statusCounts[status];
                const isSelected = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-slate-50 text-foreground-muted hover:bg-slate-100 hover:text-foreground'
                    }`}
                  >
                    {status === 'ALL' ? 'All' : status} ({count})
                  </button>
                );
              })}
            </div>
          </CardHeader>

          <CardContent className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
            {rules.length === 0 ? (
              <p className="p-2 text-xs text-foreground-muted">
                No eligibility rules created yet. Build one on the right.
              </p>
            ) : filteredRules.length === 0 ? (
              <p className="p-2 text-xs text-foreground-muted">
                No rules match your current search or filter.
              </p>
            ) : (
              filteredRules.map((r) => (
                <button
                  key={r.publicId}
                  type="button"
                  onClick={() => loadRuleIntoEditor(r)}
                  className={`w-full rounded-lg border p-3 text-left transition-all ${
                    selectedRulePublicId === r.publicId
                      ? 'border-accent bg-accent/5 ring-1 ring-accent/25 shadow-sm'
                      : 'border-border bg-surface hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-primary">
                      {r.course?.programmeCode} (v{r.version})
                    </span>
                    <Badge
                      variant={
                        r.status === 'ACTIVE'
                          ? 'success'
                          : r.status === 'DRAFT'
                            ? 'warning'
                            : 'default'
                      }
                    >
                      {r.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm font-medium text-foreground line-clamp-1">
                    {r.ruleName}
                  </p>
                  <p className="mt-0.5 text-xs text-foreground-muted line-clamp-1">
                    {r.course?.programmeName} · {r.conditions?.length || 0} condition(s)
                  </p>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* Right column: Selected Course Details + Rule Builder */}
        <div className="space-y-5 lg:col-span-8 min-w-0">
          {/* Selected Course Details Panel */}
          {coursePublicId ? (
            <Card className="border-accent/30 bg-surface">
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 bg-slate-50/70 pb-3.5">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-primary">
                        {selectedCourse?.programmeCode || activeRuleObj?.course?.programmeCode || 'COURSE'}
                      </span>
                      {selectedCourse?.programmeLevel && (
                        <Badge variant="primary">{selectedCourse.programmeLevel}</Badge>
                      )}
                      {selectedCourse?.status && (
                        <Badge
                          variant={
                            selectedCourse.status === 'ACTIVE'
                              ? 'success'
                              : selectedCourse.status === 'DRAFT'
                                ? 'warning'
                                : 'muted'
                          }
                        >
                          Course: {selectedCourse.status}
                        </Badge>
                      )}
                      {activeRuleObj && (
                        <Badge
                          variant={
                            activeRuleObj.status === 'ACTIVE'
                              ? 'success'
                              : activeRuleObj.status === 'DRAFT'
                                ? 'warning'
                                : 'default'
                          }
                        >
                          Rule v{activeRuleObj.version}: {activeRuleObj.status}
                        </Badge>
                      )}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-foreground">
                      {selectedCourse?.programmeName ||
                        activeRuleObj?.course?.programmeName ||
                        'Loading course details...'}
                    </h3>
                    {selectedCourse?.awardTitle && (
                      <p className="text-xs text-foreground-muted">
                        Award: {selectedCourse.awardTitle}
                        {selectedCourse.shortName ? ` (${selectedCourse.shortName})` : ''}
                      </p>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-md border border-border bg-slate-50/60 px-3 py-2">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-foreground-muted">
                      Category
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-foreground">
                      {selectedCourse?.programmeCategory?.name || '—'}
                    </p>
                  </div>

                  <div className="rounded-md border border-border bg-slate-50/60 px-3 py-2">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-foreground-muted">
                      Faculty Group
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-foreground">
                      {selectedCourse?.facultyGroup || '—'}
                    </p>
                  </div>

                  <div className="rounded-md border border-border bg-slate-50/60 px-3 py-2">
                    <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-foreground-muted">
                      <Clock className="h-3 w-3" />
                      Duration
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-foreground">
                      {selectedCourse
                        ? `${selectedCourse.durationYears} Yr (${selectedCourse.durationSemesters} Sem)`
                        : '—'}
                    </p>
                  </div>

                  <div className="rounded-md border border-border bg-slate-50/60 px-3 py-2">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-foreground-muted">
                      Admission Route
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-foreground">
                      {selectedCourse?.admissionRouteType?.replace(/_/g, ' ') || '—'}
                    </p>
                  </div>
                </div>

                {selectedCourse?.description && (
                  <div className="rounded-md border border-border/80 bg-white px-3 py-2.5">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-foreground-muted">
                      Course Overview
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-foreground">
                      {selectedCourse.description}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCourse?.defaultCapParticipation && (
                      <Badge variant="accent">CAP Participation</Badge>
                    )}
                    {selectedCourse?.eligibilityProfileRequired && (
                      <Badge variant="default">Eligibility Profile Required</Badge>
                    )}
                    {selectedCourse?.subjectSpecificIndexRequired && (
                      <Badge variant="default">Subject-Specific Index</Badge>
                    )}
                    {selectedCourse?.isLanguageProgramme && (
                      <Badge variant="default">Language Programme</Badge>
                    )}
                    {selectedCourse?.isProfessionalProgramme && (
                      <Badge variant="default">Professional Programme</Badge>
                    )}
                    {selectedCourse?.officialReference && (
                      <Badge variant="muted">Ref: {selectedCourse.officialReference}</Badge>
                    )}
                  </div>

                  {activeRuleObj && (
                    <span className="text-[11px] text-foreground-muted">
                      {activeRuleObj.conditions?.length || 0} condition(s) ·{' '}
                      {distinctGroups.length} group(s) · Updated{' '}
                      {new Date(activeRuleObj.updatedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="flex items-center gap-3 rounded-lg border border-dashed border-border bg-slate-50/70 px-4 py-3 text-xs text-foreground-muted">
              <BookOpen className="h-4 w-4 shrink-0 text-primary" />
              <span>
                Select a configured rule from the scrollable list on the left to inspect its course details and edit conditions, or choose a course below to create a new rule.
              </span>
            </div>
          )}

          {/* Rule Builder Card */}
          <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                {selectedRulePublicId ? `Edit Rule (v${activeRuleObj?.version ?? 1})` : 'Create Course Eligibility Rule'}
              </CardTitle>
              <p className="text-xs text-foreground-muted">
                Conditions inside a group are evaluated with <strong>AND</strong>. Multiple groups are combined with <strong>OR</strong>.
              </p>
            </div>
            {selectedRulePublicId && activeRuleObj && (
              <div className="flex gap-2">
                {activeRuleObj.status !== 'ACTIVE' ? (
                  <Button
                    size="sm"
                    onClick={() => activateMutation.mutate(selectedRulePublicId)}
                    loading={activateMutation.isPending}
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    Activate Rule
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => deactivateMutation.mutate(selectedRulePublicId)}
                    loading={deactivateMutation.isPending}
                  >
                    <PowerOff className="mr-1.5 h-3.5 w-3.5" />
                    Deactivate
                  </Button>
                )}
              </div>
            )}
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Header fields */}
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Course / Programme"
                value={coursePublicId}
                disabled={Boolean(selectedRulePublicId)}
                onChange={(e) => setCoursePublicId(e.target.value)}
                required
              >
                <option value="">Select course...</option>
                {courses.map((c) => (
                  <option key={c.publicId} value={c.publicId}>
                    {c.programmeCode} — {c.programmeName}
                  </option>
                ))}
              </Select>

              <Input
                label="Rule Name"
                placeholder="e.g., B.Sc Mathematics Eligibility"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                required
              />

              <div className="sm:col-span-2">
                <Input
                  label="Description (optional)"
                  placeholder="Prospectus clause or notes"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>

            {/* Condition Groups (OR) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Layers className="h-4 w-4 text-accent" />
                  Condition Groups (Alternative Paths — OR)
                </h4>
                <Button
                  size="sm"
                  variant="outline"
                  type="button"
                  onClick={() => {
                    const nextGroup =
                      distinctGroups.length > 0 ? Math.max(...distinctGroups) + 1 : 1;
                    setConditions((prev) => [...prev, makeEmptyCondition(nextGroup)]);
                  }}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add Alternative Group (OR)
                </Button>
              </div>

              {distinctGroups.map((groupNum, gIdx) => {
                const groupConds = conditions.filter((c) => c.conditionGroup === groupNum);
                return (
                  <div key={groupNum} className="space-y-2">
                    {gIdx > 0 && (
                      <div className="flex items-center justify-center">
                        <Badge variant="accent">OR — Alternative Eligibility Group</Badge>
                      </div>
                    )}
                    <div className="rounded-lg border border-border bg-slate-50/70 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                          Group {groupNum} (All conditions below must pass — AND)
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          type="button"
                          onClick={() =>
                            setConditions((prev) => [...prev, makeEmptyCondition(groupNum)])
                          }
                        >
                          <Plus className="mr-1 h-3.5 w-3.5" />
                          Add Condition (AND)
                        </Button>
                      </div>

                      {groupConds.map((cond) => {
                        const meta = conditionTypes.find((t) => t.type === cond.conditionType);
                        const ops = meta?.supportedOperators || ['EQUALS'];

                        return (
                          <div
                            key={cond.key}
                            className="grid grid-cols-1 gap-3 rounded-md border border-border bg-white p-3 md:grid-cols-12 md:items-end"
                          >
                            <div className="md:col-span-4">
                              <Select
                                label="Condition Type"
                                value={cond.conditionType}
                                onChange={(e) => {
                                  const nextType = e.target.value as EligibilityConditionType;
                                  const nextMeta = conditionTypes.find((t) => t.type === nextType);
                                  updateCond(cond.key, {
                                    conditionType: nextType,
                                    operator: nextMeta?.supportedOperators[0] || 'EQUALS',
                                    expectedValue: '',
                                    subjectPublicId: '',
                                  });
                                }}
                              >
                                {conditionTypes.map((ct) => (
                                  <option key={ct.type} value={ct.type}>
                                    {ct.label}
                                  </option>
                                ))}
                              </Select>
                            </div>

                            <div className="md:col-span-3">
                              <Select
                                label="Operator"
                                value={cond.operator}
                                onChange={(e) =>
                                  updateCond(cond.key, {
                                    operator: e.target.value as EligibilityConditionOperator,
                                  })
                                }
                              >
                                {ops.map((op) => (
                                  <option key={op} value={op}>
                                    {op.replace(/_/g, ' ')}
                                  </option>
                                ))}
                              </Select>
                            </div>

                            {/* Dynamic Value / Subject Field */}
                            <div className="md:col-span-4">
                              {meta?.requiresSubject ? (
                                <div className="space-y-2">
                                  <Select
                                    label="Subject"
                                    value={cond.subjectPublicId}
                                    onChange={(e) =>
                                      updateCond(cond.key, { subjectPublicId: e.target.value })
                                    }
                                  >
                                    <option value="">Select subject...</option>
                                    {subjects.map((s) => (
                                      <option key={s.publicId} value={s.publicId}>
                                        {s.subjectName} ({s.subjectCode})
                                      </option>
                                    ))}
                                  </Select>
                                  {meta.requiresExpectedValue && (
                                    <Input
                                      label="Value"
                                      type="number"
                                      value={cond.expectedValue}
                                      onChange={(e) =>
                                        updateCond(cond.key, { expectedValue: e.target.value })
                                      }
                                      placeholder="e.g., 50"
                                    />
                                  )}
                                </div>
                              ) : cond.conditionType === 'BOARD' ? (
                                <Select
                                  label="Board"
                                  value={cond.expectedValue}
                                  onChange={(e) =>
                                    updateCond(cond.key, { expectedValue: e.target.value })
                                  }
                                >
                                  <option value="">Select board...</option>
                                  {boards.map((b) => (
                                    <option key={b.publicId} value={b.boardCode}>
                                      {b.boardCode} — {b.boardName}
                                    </option>
                                  ))}
                                </Select>
                              ) : cond.conditionType === 'STREAM' ? (
                                <Select
                                  label="Stream"
                                  value={cond.expectedValue}
                                  onChange={(e) =>
                                    updateCond(cond.key, { expectedValue: e.target.value })
                                  }
                                >
                                  <option value="">Select stream...</option>
                                  {streams.map((s) => (
                                    <option key={s.publicId} value={s.streamCode}>
                                      {s.streamName} ({s.streamCode})
                                    </option>
                                  ))}
                                </Select>
                              ) : cond.conditionType === 'CUSTOM' ? (
                                <div className="space-y-2">
                                  <Select
                                    label="Approved Template"
                                    value={cond.templateCode}
                                    onChange={(e) =>
                                      updateCond(cond.key, { templateCode: e.target.value })
                                    }
                                  >
                                    {customTemplates.map((tpl) => (
                                      <option key={tpl.code} value={tpl.code}>
                                        {tpl.label}
                                      </option>
                                    ))}
                                  </Select>
                                  <Input
                                    label="Base % / Min %"
                                    type="number"
                                    value={cond.customBasePct}
                                    onChange={(e) =>
                                      updateCond(cond.key, { customBasePct: e.target.value })
                                    }
                                  />
                                </div>
                              ) : (
                                <Input
                                  label={
                                    cond.conditionType === 'SUBJECT_COMBINATION'
                                      ? 'Subject Codes (comma-separated)'
                                      : 'Expected Value'
                                  }
                                  placeholder={
                                    cond.conditionType === 'SUBJECT_COMBINATION'
                                      ? 'e.g., MAT,PHY,CHE'
                                      : cond.conditionType === 'QUALIFICATION'
                                        ? 'Higher Secondary (Plus Two)'
                                        : 'e.g., 50'
                                  }
                                  value={cond.expectedValue}
                                  onChange={(e) =>
                                    updateCond(cond.key, { expectedValue: e.target.value })
                                  }
                                />
                              )}
                            </div>

                            <div className="flex justify-end md:col-span-1">
                              <Button
                                size="sm"
                                variant="outline"
                                type="button"
                                disabled={conditions.length <= 1}
                                onClick={() =>
                                  setConditions((prev) => prev.filter((c) => c.key !== cond.key))
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                disabled={!coursePublicId || !ruleName.trim()}
                loading={saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                <Save className="mr-1.5 h-4 w-4" />
                {selectedRulePublicId ? 'Save Changes' : 'Save Draft Rule'}
              </Button>
            </div>
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
}
