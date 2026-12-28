import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calculator,
  CheckCircle2,
  FlaskConical,
  Plus,
  PowerOff,
  Save,
  Trash2,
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
  CourseIndexRuleItem,
  courseIndexRulesApi,
  IndexComponentOperation,
  IndexComponentType,
  IndexPreviewResponse,
} from '../api/course-index-rules.api';
import { extractErrorMessage } from '@/lib/utils';

interface SubjectContributionRow {
  key: string;
  componentType: 'SUBJECT_MARK_ADDITION' | 'SUBJECT_MULTIPLIER' | 'SUBJECT_PERCENTAGE_ADDITION';
  subjectPublicId: string;
  multiplier: string;
}

export function IndexCalculationRulesPage() {
  const queryClient = useQueryClient();
  const [selectedRulePublicId, setSelectedRulePublicId] = React.useState<string | null>(null);

  // Rule header state
  const [coursePublicId, setCoursePublicId] = React.useState('');
  const [qualificationName, setQualificationName] = React.useState('Higher Secondary (Plus Two)');
  const [ruleName, setRuleName] = React.useState('');
  const [description, setDescription] = React.useState('');

  // Guided Formula Builder state (Course-based: Base + Subject Contributions only)
  const [baseMethod, setBaseMethod] = React.useState<'QUALIFYING_TOTAL' | 'NORMALIZED_TOTAL'>(
    'QUALIFYING_TOTAL',
  );
  const [normalizationTarget, setNormalizationTarget] = React.useState('1200');
  const [subjectRows, setSubjectRows] = React.useState<SubjectContributionRow[]>([]);

  // Sample test panel state
  const [sampleSubjectCode, setSampleSubjectCode] = React.useState('MAT');
  const [sampleObtained, setSampleObtained] = React.useState('160');
  const [sampleMax, setSampleMax] = React.useState('200');
  const [sampleOtherObtained, setSampleOtherObtained] = React.useState('640');
  const [sampleOtherMax, setSampleOtherMax] = React.useState('800');
  const [previewResult, setPreviewResult] = React.useState<IndexPreviewResponse | null>(null);

  const rulesQuery = useQuery({
    queryKey: ['index-rules'],
    queryFn: () => courseIndexRulesApi.listRules(),
  });

  const coursesQuery = useQuery({
    queryKey: ['courses', 'all'],
    queryFn: () => coursesApi.list({ page: 1, limit: 100 }),
  });

  const subjectsQuery = useQuery({
    queryKey: ['academic-subjects', 'all'],
    queryFn: () => level3Api.listSubjects({ page: 1, limit: 100 }),
  });

  const loadRuleIntoEditor = (rule: CourseIndexRuleItem) => {
    setSelectedRulePublicId(rule.publicId);
    setCoursePublicId(rule.course?.publicId || '');
    setQualificationName(rule.qualificationName || '');
    setRuleName(rule.ruleName);
    setDescription(rule.description || '');
    setPreviewResult(null);

    const comps = rule.components || [];
    const normComp = comps.find((c) => c.componentType === 'NORMALIZED_TOTAL');
    if (normComp) {
      setBaseMethod('NORMALIZED_TOTAL');
      setNormalizationTarget(
        String(normComp.configuration?.normalizationTarget ?? normComp.fixedValue ?? '1200'),
      );
    } else {
      setBaseMethod('QUALIFYING_TOTAL');
    }

    const subjComps: SubjectContributionRow[] = comps
      .filter(
        (c) =>
          c.componentType === 'SUBJECT_MARK_ADDITION' ||
          c.componentType === 'SUBJECT_MULTIPLIER' ||
          c.componentType === 'SUBJECT_PERCENTAGE_ADDITION',
      )
      .map((c, idx) => ({
        key: c.publicId || `s-${idx}`,
        componentType: c.componentType as SubjectContributionRow['componentType'],
        subjectPublicId: c.subject?.publicId || c.subjectPublicId || '',
        multiplier: String(c.multiplier ?? '1'),
      }));
    setSubjectRows(subjComps);
  };

  const resetForNewRule = () => {
    setSelectedRulePublicId(null);
    setCoursePublicId('');
    setRuleName('');
    setDescription('');
    setBaseMethod('QUALIFYING_TOTAL');
    setNormalizationTarget('1200');
    setSubjectRows([]);
    setPreviewResult(null);
  };

  const buildComponentsPayload = () => {
    const comps: Array<{
      componentType: IndexComponentType;
      subjectPublicId?: string | null;
      operation: IndexComponentOperation;
      multiplier?: number | null;
      fixedValue?: number | null;
      sequence: number;
      configuration?: Record<string, unknown> | null;
      status: 'ACTIVE' | 'INACTIVE';
    }> = [];

    let seq = 1;
    // 1. Base Total
    if (baseMethod === 'NORMALIZED_TOTAL') {
      comps.push({
        componentType: 'NORMALIZED_TOTAL',
        operation: 'SET_BASE',
        fixedValue: Number(normalizationTarget) || 1200,
        sequence: seq++,
        configuration: { normalizationTarget: Number(normalizationTarget) || 1200 },
        status: 'ACTIVE',
      });
    } else {
      comps.push({
        componentType: 'QUALIFYING_TOTAL',
        operation: 'SET_BASE',
        sequence: seq++,
        status: 'ACTIVE',
      });
    }

    // 2. Subject Contributions
    for (const row of subjectRows) {
      if (!row.subjectPublicId) continue;
      comps.push({
        componentType: row.componentType,
        subjectPublicId: row.subjectPublicId,
        operation: 'ADD',
        multiplier: Number(row.multiplier) || 1,
        sequence: seq++,
        status: 'ACTIVE',
      });
    }

    return comps;
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const components = buildComponentsPayload();
      if (selectedRulePublicId) {
        return courseIndexRulesApi.updateRule(selectedRulePublicId, {
          ruleName,
          description: description || null,
          qualificationName: qualificationName || null,
          components,
        });
      }
      return courseIndexRulesApi.createRule({
        coursePublicId,
        boardPublicId: null,
        qualificationName: qualificationName || null,
        ruleName,
        description: description || null,
        components,
      });
    },
    onSuccess: (saved) => {
      toast.success(selectedRulePublicId ? 'Index rule updated.' : 'Draft index rule created.');
      loadRuleIntoEditor(saved);
      queryClient.invalidateQueries({ queryKey: ['index-rules'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const activateMutation = useMutation({
    mutationFn: (publicId: string) => courseIndexRulesApi.activateRule(publicId),
    onSuccess: (updated) => {
      toast.success('Index calculation rule activated.');
      loadRuleIntoEditor(updated);
      queryClient.invalidateQueries({ queryKey: ['index-rules'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const deactivateMutation = useMutation({
    mutationFn: (publicId: string) => courseIndexRulesApi.deactivateRule(publicId),
    onSuccess: (updated) => {
      toast.success('Index calculation rule deactivated.');
      loadRuleIntoEditor(updated);
      queryClient.invalidateQueries({ queryKey: ['index-rules'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const previewMutation = useMutation({
    mutationFn: () => {
      if (!selectedRulePublicId) throw new Error('Save the rule as draft before testing.');
      return courseIndexRulesApi.previewRule(selectedRulePublicId, {
        attemptCount: 1,
        isBettermentExam: false,
        subjectMarks: [
          {
            subjectCode: sampleSubjectCode.trim().toUpperCase(),
            subjectName: sampleSubjectCode.trim().toUpperCase(),
            maximumMarks: Number(sampleMax) || 200,
            obtainedMarks: Number(sampleObtained) || 0,
          },
          {
            subjectCode: 'OTHER_AGG',
            subjectName: 'Other Qualifying Subjects',
            maximumMarks: Number(sampleOtherMax) || 800,
            obtainedMarks: Number(sampleOtherObtained) || 0,
          },
        ],
        weightageClaims: [],
      });
    },
    onSuccess: (res) => {
      setPreviewResult(res);
      toast.success('Calculation preview completed.');
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const courses = coursesQuery.data?.items || [];
  const subjects = React.useMemo(
    () => subjectsQuery.data?.items || [],
    [subjectsQuery.data?.items],
  );
  const rules = rulesQuery.data || [];
  const activeRuleObj = rules.find((r) => r.publicId === selectedRulePublicId) || null;

  // Build readable formula preview string
  const readableFormula = React.useMemo(() => {
    const parts: string[] = [
      baseMethod === 'NORMALIZED_TOTAL'
        ? `Normalized Total (to ${normalizationTarget || '1200'})`
        : 'Qualifying Total',
    ];
    for (const row of subjectRows) {
      const subj = subjects.find((s) => s.publicId === row.subjectPublicId);
      const name = subj ? subj.subjectName : 'Subject';
      if (row.componentType === 'SUBJECT_PERCENTAGE_ADDITION') {
        parts.push(`(${name} % × ${row.multiplier || '1'})`);
      } else if (row.componentType === 'SUBJECT_MULTIPLIER') {
        parts.push(`(${name} Mark × ${row.multiplier || '1'})`);
      } else {
        parts.push(`${name} Mark`);
      }
    }
    return parts.join(' + ');
  }, [baseMethod, normalizationTarget, subjectRows, subjects]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Index Calculation Rules"
        description="Configure one common index mark formula per course applicable to all education boards (Kerala HSE, CBSE, CISCE, VHSE, etc.). Test with sample marks before activating."
        actions={
          <Button onClick={resetForNewRule}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Index Rule
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Saved Rules List */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base">Index Rules ({rules.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {rules.length === 0 ? (
              <p className="text-xs text-foreground-muted">
                No index calculation rules configured yet.
              </p>
            ) : (
              rules.map((r) => (
                <button
                  key={r.publicId}
                  type="button"
                  onClick={() => loadRuleIntoEditor(r)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    selectedRulePublicId === r.publicId
                      ? 'border-accent bg-accent/5'
                      : 'border-border hover:bg-slate-50'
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
                  <p className="mt-1 text-sm font-medium text-foreground">{r.ruleName}</p>
                  <p className="text-xs text-foreground-muted">
                    Scope: {r.board ? `${r.board.boardCode} (Legacy)` : 'All Education Boards (Common)'}
                  </p>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* Guided Formula Builder */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Calculator className="h-4 w-4 text-primary" />
                  {selectedRulePublicId
                    ? `Edit Index Formula (v${activeRuleObj?.version ?? 1})`
                    : 'Create Index Calculation Rule'}
                </CardTitle>
                <p className="mt-1 font-mono text-xs text-accent">{readableFormula}</p>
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
              {/* Rule Scope & Header */}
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
                  placeholder="e.g., B.Sc Mathematics — Common Formula"
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  required
                />

                <Input
                  label="Qualification"
                  value={qualificationName}
                  onChange={(e) => setQualificationName(e.target.value)}
                />

                <Input
                  label="Description (optional)"
                  placeholder="Applies to all boards (Kerala HSE, CBSE, CISCE, VHSE, etc.)"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {/* A. Base Calculation */}
              <div className="rounded-lg border border-border bg-slate-50/70 p-4 space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-primary">
                  A. Base Calculation
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    label="Base Total Method"
                    value={baseMethod}
                    onChange={(e) =>
                      setBaseMethod(e.target.value as 'QUALIFYING_TOTAL' | 'NORMALIZED_TOTAL')
                    }
                  >
                    <option value="QUALIFYING_TOTAL">Qualifying Examination Total</option>
                    <option value="NORMALIZED_TOTAL">Normalized Qualifying Total</option>
                  </Select>
                  {baseMethod === 'NORMALIZED_TOTAL' && (
                    <Input
                      label="Normalization Target (e.g. 1200)"
                      type="number"
                      min={1}
                      value={normalizationTarget}
                      onChange={(e) => setNormalizationTarget(e.target.value)}
                    />
                  )}
                </div>
              </div>

              {/* B. Subject Contributions */}
              <div className="rounded-lg border border-border bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-primary">
                    B. Subject Contributions
                  </h4>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() =>
                      setSubjectRows((prev) => [
                        ...prev,
                        {
                          key: `s-${Date.now()}`,
                          componentType: 'SUBJECT_MARK_ADDITION',
                          subjectPublicId: '',
                          multiplier: '1',
                        },
                      ])
                    }
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Add Subject Component
                  </Button>
                </div>

                {subjectRows.length === 0 ? (
                  <p className="text-xs text-foreground-muted">
                    No subject-specific addition configured (index uses base total only).
                  </p>
                ) : (
                  subjectRows.map((row) => (
                    <div
                      key={row.key}
                      className="grid grid-cols-1 gap-3 rounded-md border border-border bg-white p-3 md:grid-cols-12 md:items-end"
                    >
                      <div className="md:col-span-5">
                        <Select
                          label="Subject"
                          value={row.subjectPublicId}
                          onChange={(e) =>
                            setSubjectRows((prev) =>
                              prev.map((r) =>
                                r.key === row.key ? { ...r, subjectPublicId: e.target.value } : r,
                              ),
                            )
                          }
                        >
                          <option value="">Select subject...</option>
                          {subjects.map((s) => (
                            <option key={s.publicId} value={s.publicId}>
                              {s.subjectName} ({s.subjectCode})
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div className="md:col-span-4">
                        <Select
                          label="Contribution Type"
                          value={row.componentType}
                          onChange={(e) =>
                            setSubjectRows((prev) =>
                              prev.map((r) =>
                                r.key === row.key
                                  ? {
                                      ...r,
                                      componentType: e.target
                                        .value as SubjectContributionRow['componentType'],
                                    }
                                  : r,
                              ),
                            )
                          }
                        >
                          <option value="SUBJECT_MARK_ADDITION">Add Obtained Mark</option>
                          <option value="SUBJECT_MULTIPLIER">Obtained Mark × Multiplier</option>
                          <option value="SUBJECT_PERCENTAGE_ADDITION">
                            Subject Percentage × Multiplier
                          </option>
                        </Select>
                      </div>
                      <div className="md:col-span-2">
                        <Input
                          label="Multiplier"
                          type="number"
                          step="0.01"
                          value={row.multiplier}
                          onChange={(e) =>
                            setSubjectRows((prev) =>
                              prev.map((r) =>
                                r.key === row.key ? { ...r, multiplier: e.target.value } : r,
                              ),
                            )
                          }
                        />
                      </div>
                      <div className="flex justify-end md:col-span-1">
                        <Button
                          size="sm"
                          variant="outline"
                          type="button"
                          onClick={() =>
                            setSubjectRows((prev) => prev.filter((r) => r.key !== row.key))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-end border-t border-border pt-4">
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

          {/* C. Calculation Preview / Test Panel */}
          {selectedRulePublicId && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FlaskConical className="h-4 w-4 text-accent" />
                  C. Course Index Calculation Preview &amp; Test Panel
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input
                    label="Sample Subject Code"
                    value={sampleSubjectCode}
                    onChange={(e) => setSampleSubjectCode(e.target.value)}
                  />
                  <Input
                    label="Subject Obtained"
                    type="number"
                    value={sampleObtained}
                    onChange={(e) => setSampleObtained(e.target.value)}
                  />
                  <Input
                    label="Subject Max"
                    type="number"
                    value={sampleMax}
                    onChange={(e) => setSampleMax(e.target.value)}
                  />
                  <Input
                    label="Other Subjects Obtained"
                    type="number"
                    value={sampleOtherObtained}
                    onChange={(e) => setSampleOtherObtained(e.target.value)}
                  />
                  <Input
                    label="Other Subjects Max"
                    type="number"
                    value={sampleOtherMax}
                    onChange={(e) => setSampleOtherMax(e.target.value)}
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    loading={previewMutation.isPending}
                    onClick={() => previewMutation.mutate()}
                  >
                    Run Calculation Preview
                  </Button>
                </div>

                {previewResult && (
                  <div className="rounded-lg border border-accent/40 bg-slate-50 p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <Badge variant="accent">PREVIEW — v{previewResult.ruleVersion}</Badge>
                      <span className="text-base font-bold text-primary">
                        Course Index Mark: {previewResult.finalIndexMark}
                      </span>
                    </div>
                    <p>
                      <strong>Base:</strong> {previewResult.baseCalculation.label} ={' '}
                      {previewResult.baseCalculation.value}{' '}
                      <span className="font-mono text-foreground-muted">
                        ({previewResult.baseCalculation.formula})
                      </span>
                    </p>
                    {previewResult.subjectContributions.map((sc, i) => (
                      <p key={i}>
                        <strong>{sc.subject}:</strong> +{sc.contribution}{' '}
                        <span className="font-mono text-foreground-muted">({sc.formula})</span>
                      </p>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
