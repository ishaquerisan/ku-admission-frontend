import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Download,
  Eye,
  ListOrdered,
  Play,
  Plus,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
import { rankListsApi } from '../api/rank-lists.api';
import { collegesApi } from '@/features/colleges/api/colleges.api';
import { coursesApi } from '@/features/courses/api/courses.api';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function RankListWorkspacePage() {
  const navigate = useNavigate();
  const { activeAdmissionType, activeAdmissionCycle, availableCycles } =
    useAdmissionContext();
  const queryClient = useQueryClient();
  const streamCode = activeAdmissionType?.code ?? 'UG';

  const [activeTab, setActiveTab] = React.useState<'workspace' | 'policies'>('workspace');
  const [selectedCycleId, setSelectedCycleId] = React.useState<string>(
    activeAdmissionCycle?.publicId ?? availableCycles[0]?.publicId ?? '',
  );
  const [selectedPolicyVersionId, setSelectedPolicyVersionId] = React.useState<string>('');
  const [listSearch, setListSearch] = React.useState('');
  const [listCollegeFilter, setListCollegeFilter] = React.useState('');
  const [listCourseFilter, setListCourseFilter] = React.useState('');
  const [listTypeFilter, setListTypeFilter] = React.useState('');
  const [listStatusFilter, setListStatusFilter] = React.useState('');
  const [newPolicyCode, setNewPolicyCode] = React.useState('');
  const [newPolicyName, setNewPolicyName] = React.useState('');

  React.useEffect(() => {
    if (!selectedCycleId && (activeAdmissionCycle?.publicId || availableCycles[0]?.publicId)) {
      setSelectedCycleId(activeAdmissionCycle?.publicId ?? availableCycles[0]?.publicId ?? '');
    }
  }, [activeAdmissionCycle?.publicId, availableCycles, selectedCycleId]);

  const policySetsQuery = useQuery({
    queryKey: ['rank-list-policies', activeAdmissionType?.publicId],
    queryFn: rankListsApi.listPolicySets,
  });

  const publishedVersions = React.useMemo(
    () =>
      (policySetsQuery.data ?? []).flatMap((s) =>
        (s.versions ?? [])
          .filter((v) => v.status === 'PUBLISHED')
          .map((v) => ({
            ...v,
            setCode: s.code,
            setName: s.name,
          })),
      ),
    [policySetsQuery.data],
  );

  React.useEffect(() => {
    if (
      activeTab === 'workspace' &&
      publishedVersions.length > 0 &&
      !publishedVersions.some((v) => v.publicId === selectedPolicyVersionId)
    ) {
      setSelectedPolicyVersionId(publishedVersions[0].publicId);
    }
  }, [activeTab, publishedVersions, selectedPolicyVersionId]);

  const policyDetailQuery = useQuery({
    queryKey: ['rank-list-policy-version', selectedPolicyVersionId],
    queryFn: () => rankListsApi.getPolicyVersion(selectedPolicyVersionId),
    enabled: Boolean(selectedPolicyVersionId),
  });

  const batchesQuery = useQuery({
    queryKey: ['rank-list-batches', selectedCycleId],
    queryFn: () => rankListsApi.listBatches(selectedCycleId),
    enabled: Boolean(selectedCycleId),
  });

  const collegesQuery = useQuery({
    queryKey: ['colleges', 'all'],
    queryFn: () => collegesApi.list({ page: 1, limit: 100 }),
  });

  const coursesQuery = useQuery({
    queryKey: ['courses', 'all'],
    queryFn: () => coursesApi.list({ page: 1, limit: 100 }),
  });

  const listsQuery = useQuery({
    queryKey: [
      'rank-lists',
      activeAdmissionType?.publicId,
      selectedCycleId,
      listCollegeFilter,
      listCourseFilter,
    ],
    queryFn: () =>
      rankListsApi.listRankLists({
        cyclePublicId: selectedCycleId || undefined,
        collegePublicId: listCollegeFilter || undefined,
        coursePublicId: listCourseFilter || undefined,
      }),
  });

  const filteredRankLists = React.useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return (listsQuery.data ?? []).filter((l) => {
      if (listTypeFilter && l.rankListType !== listTypeFilter) return false;
      if (listStatusFilter && l.status !== listStatusFilter) return false;
      if (q) {
        const hay = `${l.rankListCode} ${l.rankListName} ${l.course?.programmeName ?? ''} ${l.course?.programmeCode ?? ''} ${l.college?.name ?? ''} ${l.category?.code ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listsQuery.data, listSearch, listTypeFilter, listStatusFilter]);

  const createPolicyMutation = useMutation({
    mutationFn: () =>
      rankListsApi.createPolicySet({ code: newPolicyCode, name: newPolicyName }),
    onSuccess: (createdSet) => {
      toast.success(`${streamCode} ranking policy set created with v1 (DRAFT).`);
      setNewPolicyCode('');
      setNewPolicyName('');
      queryClient.invalidateQueries({ queryKey: ['rank-list-policies'] });
      const firstVer = createdSet?.versions?.[0];
      if (firstVer?.publicId) {
        setSelectedPolicyVersionId(firstVer.publicId);
      }
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const createVersionMutation = useMutation({
    mutationFn: (setPublicId: string) => rankListsApi.createPolicyVersion(setPublicId),
    onSuccess: (ver) => {
      toast.success(`Version v${ver.versionNumber} (DRAFT) created.`);
      queryClient.invalidateQueries({ queryKey: ['rank-list-policies'] });
      setSelectedPolicyVersionId(ver.publicId);
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const policyLifecycleMutation = useMutation({
    mutationFn: (action: 'submit' | 'approve' | 'publish') => {
      if (action === 'submit') return rankListsApi.submitPolicyVersion(selectedPolicyVersionId);
      if (action === 'approve') return rankListsApi.approvePolicyVersion(selectedPolicyVersionId);
      return rankListsApi.publishPolicyVersion(selectedPolicyVersionId);
    },
    onSuccess: (_, action) => {
      toast.success(`Ranking policy ${action}ed.`);
      queryClient.invalidateQueries({ queryKey: ['rank-list-policies'] });
      queryClient.invalidateQueries({ queryKey: ['rank-list-policy-version', selectedPolicyVersionId] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const updatePolicyMutation = useMutation({
    mutationFn: (payload: Parameters<typeof rankListsApi.updatePolicyVersion>[1]) =>
      rankListsApi.updatePolicyVersion(selectedPolicyVersionId, payload),
    onSuccess: () => {
      toast.success('Ranking policy updated.');
      queryClient.invalidateQueries({ queryKey: ['rank-list-policy-version', selectedPolicyVersionId] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const generateMutation = useMutation({
    mutationFn: (mode: 'PREVIEW' | 'OFFICIAL') =>
      mode === 'PREVIEW'
        ? rankListsApi.generatePreview(selectedCycleId, selectedPolicyVersionId)
        : rankListsApi.generateOfficial(selectedCycleId, selectedPolicyVersionId),
    onSuccess: (batch) => {
      toast.success(
        `${batch.generationMode} batch ${batch.batchNumber} generated (${batch.totalListsGenerated} lists, ${batch.totalEntriesRanked} ranked, ${batch.totalExclusions} excluded).`,
      );
      queryClient.invalidateQueries({ queryKey: ['rank-list-batches', selectedCycleId] });
      queryClient.invalidateQueries({ queryKey: ['rank-lists'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const batchActionMutation = useMutation({
    mutationFn: ({ batchId, action }: { batchId: string; action: 'submit' | 'approve' | 'reject' | 'publish' }) => {
      if (action === 'submit') return rankListsApi.submitBatch(batchId);
      if (action === 'approve') return rankListsApi.approveBatch(batchId);
      if (action === 'reject') return rankListsApi.rejectBatch(batchId, 'Returned for review');
      return rankListsApi.publishBatch(batchId);
    },
    onSuccess: (_, { action }) => {
      toast.success(`Rank list batch ${action}ed.`);
      queryClient.invalidateQueries({ queryKey: ['rank-list-batches', selectedCycleId] });
      queryClient.invalidateQueries({ queryKey: ['rank-lists'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const pv = policyDetailQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${streamCode} Rank List Generation & Publication`}
        description={`Generate General/Open Merit and Category-wise rank lists from approved Level 5 final index scores and published Level 6 seat matrices for ${activeAdmissionType?.name ?? streamCode}.`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={activeTab === 'workspace' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setActiveTab('workspace')}
            >
              <ListOrdered className="h-4 w-4" /> Rank Lists &amp; Batches
            </Button>
            <Button
              variant={activeTab === 'policies' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setActiveTab('policies')}
            >
              <ShieldCheck className="h-4 w-4" /> Ranking Policies &amp; Tie-Breaks
            </Button>
          </div>
        }
      />

      {activeTab === 'policies' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">New {streamCode} Ranking Policy Set</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  placeholder={`Code (e.g. ${streamCode}-RANK-2025)`}
                  value={newPolicyCode}
                  onChange={(e) => setNewPolicyCode(e.target.value)}
                />
                <Input
                  placeholder="Policy Name"
                  value={newPolicyName}
                  onChange={(e) => setNewPolicyName(e.target.value)}
                />
                <Button
                  className="w-full"
                  disabled={!newPolicyCode.trim() || !newPolicyName.trim() || createPolicyMutation.isPending}
                  onClick={() => createPolicyMutation.mutate()}
                >
                  <Plus className="h-4 w-4" /> Create Ranking Policy Set
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {streamCode} Ranking Policies ({policySetsQuery.data?.length ?? 0})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(policySetsQuery.data ?? []).length === 0 ? (
                  <p className="text-sm text-foreground-muted">
                    No ranking policies configured for {streamCode}. UG policies are never auto-copied.
                  </p>
                ) : (
                  (policySetsQuery.data ?? []).map((set) => (
                    <div key={set.publicId} className="rounded border border-border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{set.name}</p>
                        <Badge variant="default">{set.code}</Badge>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {(set.versions ?? []).map((v) => (
                          <button
                            key={v.publicId}
                            type="button"
                            onClick={() => setSelectedPolicyVersionId(v.publicId)}
                            className={`rounded border px-2 py-1 text-xs font-medium ${
                              selectedPolicyVersionId === v.publicId
                                ? 'border-primary bg-primary text-white'
                                : 'border-border bg-surface text-foreground'
                            }`}
                          >
                            v{v.versionNumber} · {v.status}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={createVersionMutation.isPending}
                          onClick={() => createVersionMutation.mutate(set.publicId)}
                          className="inline-flex items-center gap-1 rounded border border-dashed border-primary/50 px-2 py-1 text-xs font-medium text-primary hover:bg-primary/5"
                        >
                          <Plus className="h-3 w-3" /> New Version
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-7">
            {!pv ? (
              <Card>
                <CardContent className="p-8 text-center text-sm text-foreground-muted">
                  Select a ranking policy version to configure scope, tie-break sequence, final tie rule, and category lists.
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">
                      {pv.policySet?.name} (v{pv.versionNumber})
                    </CardTitle>
                    <p className="text-xs text-foreground-muted">{pv.sourceReference || 'No reference'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={pv.status === 'PUBLISHED' ? 'success' : 'warning'}>
                      {pv.status}
                    </Badge>
                    {pv.status === 'DRAFT' && (
                      <Button size="sm" onClick={() => policyLifecycleMutation.mutate('submit')}>
                        Submit
                      </Button>
                    )}
                    {pv.status === 'SUBMITTED' && (
                      <Button size="sm" onClick={() => policyLifecycleMutation.mutate('approve')}>
                        Approve
                      </Button>
                    )}
                    {pv.status === 'APPROVED' && (
                      <Button size="sm" onClick={() => policyLifecycleMutation.mutate('publish')}>
                        Publish
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-medium text-foreground-muted">Ranking Scope</label>
                      <select
                        value={pv.rankingScope}
                        disabled={pv.status !== 'DRAFT'}
                        onChange={(e) => updatePolicyMutation.mutate({ rankingScope: e.target.value })}
                        className="h-9 w-full rounded border border-border bg-surface px-2"
                      >
                        <option value="COLLEGE_COURSE">COLLEGE_COURSE</option>
                        {pv.rankingScope && pv.rankingScope !== 'COLLEGE_COURSE' && (
                          <option value={pv.rankingScope} disabled>
                            {pv.rankingScope} (Legacy)
                          </option>
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-foreground-muted">Final Tie Policy</label>
                      <select
                        value={pv.finalTiePolicy}
                        disabled={pv.status !== 'DRAFT'}
                        onChange={(e) => updatePolicyMutation.mutate({ finalTiePolicy: e.target.value })}
                        className="h-9 w-full rounded border border-border bg-surface px-2"
                      >
                        <option value="UNIVERSITY_DEFINED_FINAL_RULE">UNIVERSITY_DEFINED_FINAL_RULE</option>
                        {pv.finalTiePolicy && pv.finalTiePolicy !== 'UNIVERSITY_DEFINED_FINAL_RULE' && (
                          <option value={pv.finalTiePolicy} disabled>
                            {pv.finalTiePolicy} (Legacy)
                          </option>
                        )}
                      </select>
                    </div>
                  </div>

                  <div>
                    <h4 className="mb-1.5 font-semibold uppercase text-foreground-muted">
                      Tie-Break Sequence ({pv.tieBreakRules?.length ?? 0})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {(pv.tieBreakRules ?? []).map((r) => (
                        <Badge key={r.publicId} variant="accent">
                          #{r.sequence}: {r.fieldCode} ({r.sortDirection})
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="mb-1.5 font-semibold uppercase text-foreground-muted">
                      Configured Category Rank Lists ({pv.categories?.length ?? 0})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {(pv.categories ?? []).map((c) => (
                        <Badge key={c.publicId} variant="default">
                          {c.category?.code} ({c.listType})
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Generation Controls */}
          <Card>
            <CardContent className="flex flex-wrap items-end gap-3 p-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground-muted">
                  {streamCode} Admission Cycle
                </label>
                <select
                  value={selectedCycleId}
                  onChange={(e) => setSelectedCycleId(e.target.value)}
                  className="h-9 rounded-md border border-border bg-surface px-3 text-xs"
                >
                  <option value="">Select Cycle</option>
                  {availableCycles.map((c) => (
                    <option key={c.publicId} value={c.publicId}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground-muted">
                  Published Ranking Policy ({publishedVersions.length})
                </label>
                <select
                  value={selectedPolicyVersionId}
                  onChange={(e) => setSelectedPolicyVersionId(e.target.value)}
                  className="h-9 rounded-md border border-border bg-surface px-3 text-xs"
                >
                  <option value="">Select Published Policy</option>
                  {publishedVersions.map((v) => (
                    <option key={v.publicId} value={v.publicId}>
                      {v.setCode} — {v.setName} (v{v.versionNumber})
                    </option>
                  ))}
                </select>
              </div>
              <Button
                variant="secondary"
                disabled={!selectedCycleId || !selectedPolicyVersionId || generateMutation.isPending}
                onClick={() => generateMutation.mutate('PREVIEW')}
              >
                <Eye className="h-4 w-4" /> Generate Preview
              </Button>
              <Button
                disabled={!selectedCycleId || !selectedPolicyVersionId || generateMutation.isPending}
                onClick={() => generateMutation.mutate('OFFICIAL')}
              >
                <Play className="h-4 w-4" /> Generate Official Batch
              </Button>
            </CardContent>
          </Card>

          {/* Batches */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Generation Batches ({batchesQuery.data?.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-foreground-muted">
                    <tr>
                      <th className="py-2 pr-3">Batch #</th>
                      <th className="py-2 pr-3">Mode</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Lists / Ranked / Excluded</th>
                      <th className="py-2 text-right">Workflow</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(batchesQuery.data ?? []).map((b) => (
                      <tr key={b.publicId}>
                        <td className="py-2 pr-3 font-semibold">{b.batchNumber}</td>
                        <td className="py-2 pr-3">
                          <Badge variant={b.generationMode === 'OFFICIAL' ? 'accent' : 'default'}>
                            {b.generationMode}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3">
                          <Badge variant={b.status === 'PUBLISHED' ? 'success' : 'warning'}>
                            {b.status}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3">
                          {b.totalListsGenerated} lists · {b.totalEntriesRanked} ranked ·{' '}
                          {b.totalExclusions} excluded
                        </td>
                        <td className="py-2 text-right">
                          <div className="inline-flex gap-1.5">
                            {b.generationMode === 'OFFICIAL' && b.status === 'COMPLETED' && (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                  batchActionMutation.mutate({ batchId: b.publicId, action: 'submit' })
                                }
                              >
                                <Send className="h-3.5 w-3.5" /> Submit
                              </Button>
                            )}
                            {b.status === 'SUBMITTED' && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    batchActionMutation.mutate({ batchId: b.publicId, action: 'approve' })
                                  }
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() =>
                                    batchActionMutation.mutate({ batchId: b.publicId, action: 'reject' })
                                  }
                                >
                                  Return
                                </Button>
                              </>
                            )}
                            {b.status === 'APPROVED' && (
                              <Button
                                size="sm"
                                onClick={() =>
                                  batchActionMutation.mutate({ batchId: b.publicId, action: 'publish' })
                                }
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Publish
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Generated Rank Lists */}
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">
                  {streamCode} General &amp; Category Rank Lists ({filteredRankLists.length})
                </CardTitle>
                {(listCollegeFilter ||
                  listCourseFilter ||
                  listTypeFilter ||
                  listStatusFilter ||
                  listSearch) && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setListCollegeFilter('');
                      setListCourseFilter('');
                      setListTypeFilter('');
                      setListStatusFilter('');
                      setListSearch('');
                    }}
                  >
                    <X className="h-3.5 w-3.5" /> Clear Filters
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                <select
                  value={listCollegeFilter}
                  onChange={(e) => setListCollegeFilter(e.target.value)}
                  className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs"
                >
                  <option value="">All Colleges (College-wise)</option>
                  {(collegesQuery.data?.items ?? []).map((col) => (
                    <option key={col.publicId} value={col.publicId}>
                      {col.name} ({col.collegeCode})
                    </option>
                  ))}
                </select>

                <select
                  value={listCourseFilter}
                  onChange={(e) => setListCourseFilter(e.target.value)}
                  className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs"
                >
                  <option value="">All Courses (Course-wise)</option>
                  {(coursesQuery.data?.items ?? []).map((c) => (
                    <option key={c.publicId} value={c.publicId}>
                      {c.programmeCode} — {c.programmeName}
                    </option>
                  ))}
                </select>

                <select
                  value={listTypeFilter}
                  onChange={(e) => setListTypeFilter(e.target.value)}
                  className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs"
                >
                  <option value="">All List Types</option>
                  <option value="GENERAL">GENERAL</option>
                  <option value="CATEGORY">CATEGORY</option>
                  <option value="SUBCATEGORY">SUBCATEGORY</option>
                  <option value="SPECIAL">SPECIAL</option>
                </select>

                <select
                  value={listStatusFilter}
                  onChange={(e) => setListStatusFilter(e.target.value)}
                  className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs"
                >
                  <option value="">All Statuses</option>
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="PREVIEW">PREVIEW</option>
                </select>

                <Input
                  placeholder="Search code, course, category..."
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-foreground-muted">
                    <tr>
                      <th className="py-2 pr-3">Code</th>
                      <th className="py-2 pr-3">Rank List &amp; Course</th>
                      <th className="py-2 pr-3">College</th>
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3 text-right">Candidates</th>
                      <th className="py-2 pr-3 text-right">Matrix Seats</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredRankLists.map((l) => (
                      <tr key={l.publicId}>
                        <td className="py-2 pr-3 font-medium">{l.rankListCode}</td>
                        <td className="py-2 pr-3">
                          <p className="font-medium text-foreground">{l.rankListName}</p>
                          {l.course && (
                            <p className="font-mono text-[11px] text-foreground-muted">
                              {l.course.programmeCode} — {l.course.programmeName}
                            </p>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-foreground-muted">
                          {l.college ? `${l.college.name} (${l.college.collegeCode})` : 'All Colleges'}
                        </td>
                        <td className="py-2 pr-3">
                          <Badge variant={l.rankListType === 'GENERAL' ? 'accent' : 'default'}>
                            {l.category?.code || l.rankListType}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">{l.candidateCount}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">
                          {l.seatMatrixSeats ?? '—'}
                        </td>
                        <td className="py-2 pr-3">
                          <Badge variant={l.status === 'PUBLISHED' ? 'success' : 'warning'}>
                            {l.status}
                          </Badge>
                        </td>
                        <td className="py-2 text-right">
                          <div className="inline-flex gap-1.5">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => navigate(`/rank-lists/${l.publicId}`)}
                            >
                              View Entries
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => rankListsApi.downloadCsv(l.publicId, l.rankListCode)}
                            >
                              <Download className="h-3.5 w-3.5" /> CSV
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
