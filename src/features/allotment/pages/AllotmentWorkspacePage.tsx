import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Eye,
  GitBranch,
  Layers,
  Play,
  Plus,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
import { allotmentApi } from '../api/allotment.api';
import { rankListsApi } from '@/features/rank-lists/api/rank-lists.api';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function AllotmentWorkspacePage() {
  const navigate = useNavigate();
  const { activeAdmissionType, activeAdmissionCycle, availableCycles } =
    useAdmissionContext();
  const queryClient = useQueryClient();
  const streamCode = activeAdmissionType?.code ?? 'UG';

  const [selectedCycleId, setSelectedCycleId] = React.useState<string>(
    activeAdmissionCycle?.publicId ?? availableCycles[0]?.publicId ?? '',
  );
  const [selectedRankBatchId, setSelectedRankBatchId] = React.useState<string>('');
  const [showVacancyMatrix, setShowVacancyMatrix] = React.useState<boolean>(false);
  const [vacancyCollegeFilter, setVacancyCollegeFilter] = React.useState<string>('');
  const [vacancyCourseFilter, setVacancyCourseFilter] = React.useState<string>('');

  const [roundCode, setRoundCode] = React.useState('');
  const [roundName, setRoundName] = React.useState('');
  const [roundType, setRoundType] = React.useState('FIRST');
  const [enableConversion, setEnableConversion] = React.useState(false);

  React.useEffect(() => {
    if (!selectedCycleId && (activeAdmissionCycle?.publicId || availableCycles[0]?.publicId)) {
      setSelectedCycleId(activeAdmissionCycle?.publicId ?? availableCycles[0]?.publicId ?? '');
    }
  }, [activeAdmissionCycle?.publicId, availableCycles, selectedCycleId]);

  const roundsQuery = useQuery({
    queryKey: ['allotment-rounds', selectedCycleId],
    queryFn: () => allotmentApi.listRounds(selectedCycleId),
    enabled: Boolean(selectedCycleId),
  });

  const runsQuery = useQuery({
    queryKey: ['allotment-runs', activeAdmissionType?.publicId, selectedCycleId],
    queryFn: () => allotmentApi.listRuns(selectedCycleId || undefined),
  });

  const rankBatchesQuery = useQuery({
    queryKey: ['allotment-rank-list-batches', selectedCycleId],
    queryFn: () => rankListsApi.listBatches(selectedCycleId),
    enabled: Boolean(selectedCycleId),
  });

  const vacancyMatrixQuery = useQuery({
    queryKey: ['allotment-vacancy-seat-matrix', selectedCycleId],
    queryFn: () => allotmentApi.getVacancySeatMatrix(selectedCycleId),
    enabled: Boolean(selectedCycleId),
  });

  // Published rank list batches first; also allow APPROVED batches for Trial runs
  const eligibleRankBatches = React.useMemo(() => {
    const all = rankBatchesQuery.data ?? [];
    return all.filter((b) => b.status === 'PUBLISHED' || b.status === 'APPROVED');
  }, [rankBatchesQuery.data]);

  const publishedRankBatches = React.useMemo(
    () => eligibleRankBatches.filter((b) => b.status === 'PUBLISHED'),
    [eligibleRankBatches],
  );

  // Auto-select latest PUBLISHED batch (or latest APPROVED if none published yet)
  React.useEffect(() => {
    if (eligibleRankBatches.length === 0) {
      setSelectedRankBatchId('');
      return;
    }
    const stillExists = eligibleRankBatches.some((b) => b.publicId === selectedRankBatchId);
    if (!stillExists) {
      const preferred = publishedRankBatches[0] ?? eligibleRankBatches[0];
      setSelectedRankBatchId(preferred?.publicId ?? '');
    }
  }, [eligibleRankBatches, publishedRankBatches, selectedRankBatchId]);

  const selectedBatchObj = React.useMemo(
    () => eligibleRankBatches.find((b) => b.publicId === selectedRankBatchId) ?? null,
    [eligibleRankBatches, selectedRankBatchId],
  );

  // Distinct college & course filter options for the Vacancy Seat Matrix table
  const vacancyItems = React.useMemo(
    () => vacancyMatrixQuery.data?.items ?? [],
    [vacancyMatrixQuery.data?.items],
  );

  const vacancyColleges = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const item of vacancyItems) {
      map.set(item.collegeCode, `${item.collegeCode} — ${item.collegeName}`);
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [vacancyItems]);

  const vacancyCourses = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const item of vacancyItems) {
      map.set(item.courseCode, `${item.courseCode} — ${item.courseName}`);
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [vacancyItems]);

  const filteredVacancyItems = React.useMemo(() => {
    return vacancyItems.filter((item) => {
      if (vacancyCollegeFilter && item.collegeCode !== vacancyCollegeFilter) return false;
      if (vacancyCourseFilter && item.courseCode !== vacancyCourseFilter) return false;
      return true;
    });
  }, [vacancyItems, vacancyCollegeFilter, vacancyCourseFilter]);

  const createRoundMutation = useMutation({
    mutationFn: () =>
      allotmentApi.createRound(selectedCycleId, {
        roundNumber: (roundsQuery.data?.length ?? 0) + 1,
        roundCode,
        roundName,
        roundType,
        allowUpgrades: true,
        enableVacancyConversion: enableConversion,
      }),
    onSuccess: () => {
      toast.success('Allotment round created.');
      setRoundCode('');
      setRoundName('');
      queryClient.invalidateQueries({ queryKey: ['allotment-rounds', selectedCycleId] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const executeMutation = useMutation({
    mutationFn: ({ roundId, mode }: { roundId: string; mode: 'TRIAL' | 'OFFICIAL' }) => {
      const payload = {
        rankListBatchPublicId: selectedRankBatchId || undefined,
      };
      return mode === 'TRIAL'
        ? allotmentApi.runTrial(roundId, payload)
        : allotmentApi.runOfficial(roundId, payload);
    },
    onSuccess: (run) => {
      toast.success(
        `${run.runMode} run ${run.runNumber} completed (${run.allottedCount} allotted, ${run.upgradedCount} upgraded, ${run.iterationsExecuted} IGCVR iterations).`,
      );
      queryClient.invalidateQueries({ queryKey: ['allotment-runs'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const runActionMutation = useMutation({
    mutationFn: ({ runId, action }: { runId: string; action: 'submit' | 'approve' | 'publish' }) => {
      if (action === 'submit') return allotmentApi.submitRun(runId);
      if (action === 'approve') return allotmentApi.approveRun(runId);
      return allotmentApi.publishRun(runId);
    },
    onSuccess: (_, { action }) => {
      toast.success(`Allotment run ${action}ed.`);
      queryClient.invalidateQueries({ queryKey: ['allotment-runs'] });
      queryClient.invalidateQueries({ queryKey: ['allotment-rounds', selectedCycleId] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${streamCode} Iterative Allotment Engine (IGCVR)`}
        description={`Select a published Rank List Generation Batch and verify the First Allotment Vacancy Seat Matrix (initialized from the current published Seat Matrix) before executing Trial or Official IGCVR runs.`}
        actions={
          <select
            value={selectedCycleId}
            onChange={(e) => {
              setSelectedCycleId(e.target.value);
              setSelectedRankBatchId('');
              setVacancyCollegeFilter('');
              setVacancyCourseFilter('');
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-xs font-medium"
          >
            <option value="">Select {streamCode} Cycle</option>
            {availableCycles.map((c) => (
              <option key={c.publicId} value={c.publicId}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        }
      />

      {/* First Allotment Inputs: Published Rank List Batch & Default Vacancy Seat Matrix */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 1. Published Rank List Generation Batch Selector */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" />
                1. Published Rank List Generation Batch
              </span>
              <Badge variant={publishedRankBatches.length > 0 ? 'success' : 'warning'}>
                {publishedRankBatches.length} Published
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground-muted">
                Select Rank List Batch for Allotment
              </label>
              <select
                value={selectedRankBatchId}
                onChange={(e) => setSelectedRankBatchId(e.target.value)}
                className="h-9 w-full rounded-md border border-border bg-surface px-3 text-xs font-medium"
                disabled={eligibleRankBatches.length === 0}
              >
                {eligibleRankBatches.length === 0 ? (
                  <option value="">No Published / Approved Rank List Batches available</option>
                ) : (
                  eligibleRankBatches.map((b) => (
                    <option key={b.publicId} value={b.publicId}>
                      {b.batchNumber} ({b.status}
                      {b.status === 'APPROVED' ? ' — Trial Only' : ''}) ·{' '}
                      {b.totalListsGenerated} lists · {b.totalEntriesRanked} entries
                    </option>
                  ))
                )}
              </select>
            </div>

            {selectedBatchObj ? (
              <div className="flex flex-wrap items-center gap-2 rounded-md bg-surface-muted/60 px-3 py-2 text-xs">
                <Badge variant={selectedBatchObj.status === 'PUBLISHED' ? 'success' : 'warning'}>
                  {selectedBatchObj.status}
                </Badge>
                <span className="font-semibold">{selectedBatchObj.batchNumber}</span>
                <span className="text-foreground-muted">
                  · {selectedBatchObj.totalListsGenerated} rank lists ·{' '}
                  {selectedBatchObj.totalEntriesRanked} ranked entries
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-md border border-dashed border-border px-3 py-2 text-xs text-foreground-muted">
                <span>Publish a Rank List batch first to run Official Allotment.</span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate('/rank-lists')}
                >
                  Go to Rank Lists
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 2. Unified Live Vacancy Seat Matrix (All Rounds: 1st, 2nd, 3rd...) */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                2. Live Vacancy Seat Matrix (Unified Engine)
              </span>
              <Badge variant="accent">
                {(vacancyMatrixQuery.data?.permanentlyJoinedSeats ?? 0) === 0
                  ? 'Full Vacancy'
                  : 'Live Updated'}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-foreground-muted">
              {vacancyMatrixQuery.data?.note ??
                'Automatically deducts Permanently Joined seats. Considers Temp-Joined (for upgrade), Unallotted, and Reconsider-Approved students in every round.'}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-md bg-surface-muted/60 px-3 py-2">
                <div className="text-[11px] text-foreground-muted">Published Seats</div>
                <div className="text-base font-bold tabular-nums">
                  {vacancyMatrixQuery.data?.totalSeats ?? 0}
                </div>
              </div>
              <div className="rounded-md bg-surface-muted/60 px-3 py-2">
                <div className="text-[11px] text-foreground-muted">Perm. Joined</div>
                <div className="text-base font-bold tabular-nums text-emerald-700">
                  {vacancyMatrixQuery.data?.permanentlyJoinedSeats ?? 0}
                </div>
              </div>
              <div className="rounded-md bg-surface-muted/60 px-3 py-2">
                <div className="text-[11px] text-foreground-muted">Temp. Joined</div>
                <div className="text-base font-bold tabular-nums text-amber-700">
                  {vacancyMatrixQuery.data?.temporarilyJoinedSeats ?? 0}
                </div>
              </div>
              <div className="rounded-md bg-surface-muted/60 px-3 py-2">
                <div className="text-[11px] text-foreground-muted">Available Vacant</div>
                <div className="text-base font-bold tabular-nums text-primary">
                  {vacancyMatrixQuery.data?.totalVacantSeats ?? vacancyMatrixQuery.data?.totalSeats ?? 0}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Button
                size="sm"
                variant="secondary"
                disabled={vacancyItems.length === 0}
                onClick={() => setShowVacancyMatrix((v) => !v)}
              >
                {showVacancyMatrix ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" /> Hide Vacancy Seat Matrix
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" /> View Vacancy Seat Matrix ({vacancyItems.length})
                  </>
                )}
              </Button>
              {vacancyItems.length === 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate('/seat-matrix')}
                >
                  Generate Seat Matrix
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Expandable Vacancy Seat Matrix Table with College & Course Filters */}
      {showVacancyMatrix && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-base">
                Vacancy Seat Matrix — Current Published Seats ({filteredVacancyItems.length} of{' '}
                {vacancyItems.length})
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={vacancyCollegeFilter}
                  onChange={(e) => setVacancyCollegeFilter(e.target.value)}
                  className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs"
                >
                  <option value="">All Colleges ({vacancyColleges.length})</option>
                  {vacancyColleges.map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  value={vacancyCourseFilter}
                  onChange={(e) => setVacancyCourseFilter(e.target.value)}
                  className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs"
                >
                  <option value="">All Courses ({vacancyCourses.length})</option>
                  {vacancyCourses.map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
                {(vacancyCollegeFilter || vacancyCourseFilter) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setVacancyCollegeFilter('');
                      setVacancyCourseFilter('');
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="max-h-96 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-border bg-surface text-foreground-muted">
                  <tr>
                    <th className="py-2 pr-3">College</th>
                    <th className="py-2 pr-3">Course</th>
                    <th className="py-2 pr-3 text-right">Total Vacant</th>
                    <th className="py-2">Category-wise Vacant Seats (Default = Current Seat Matrix)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredVacancyItems.map((item) => (
                    <tr key={item.seatMatrixPublicId}>
                      <td className="py-2 pr-3 align-top">
                        <div className="font-semibold">{item.collegeCode}</div>
                        <div className="text-[11px] text-foreground-muted">{item.collegeName}</div>
                      </td>
                      <td className="py-2 pr-3 align-top">
                        <div className="font-semibold">{item.courseCode}</div>
                        <div className="text-[11px] text-foreground-muted">{item.courseName}</div>
                      </td>
                      <td className="py-2 pr-3 text-right align-top font-bold tabular-nums text-primary">
                        {item.vacantTotal}
                      </td>
                      <td className="py-2 align-top">
                        <div className="flex flex-wrap gap-1.5">
                          {item.pools.map((p) => (
                            <span
                              key={`${p.poolCode}-${p.categoryCode}-${p.seatType}`}
                              className="inline-flex items-center gap-1 rounded border border-border bg-surface-muted/50 px-1.5 py-0.5 text-[11px]"
                            >
                              <span className="font-medium">{p.categoryCode}</span>
                              <span className="font-bold text-primary">{p.vacantSeats}</span>
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create Round & Execute IGCVR */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <GitBranch className="h-4 w-4 text-primary" />
            Allotment Rounds ({roundsQuery.data?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            <Input
              placeholder={`Code (e.g. ${streamCode}-R1)`}
              value={roundCode}
              onChange={(e) => setRoundCode(e.target.value)}
            />
            <Input
              placeholder="Round Name (e.g. First Allotment)"
              value={roundName}
              onChange={(e) => setRoundName(e.target.value)}
              className="sm:col-span-2"
            />
            <select
              value={roundType}
              onChange={(e) => setRoundType(e.target.value)}
              className="h-9 rounded-md border border-border bg-surface px-2.5 text-xs"
            >
              <option value="TRIAL">TRIAL</option>
              <option value="FIRST">FIRST</option>
              <option value="SECOND">SECOND</option>
              <option value="THIRD">THIRD</option>
              <option value="SUPPLEMENTARY">SUPPLEMENTARY</option>
              <option value="SPECIAL">SPECIAL</option>
            </select>
            <Button
              disabled={!selectedCycleId || !roundCode.trim() || !roundName.trim() || createRoundMutation.isPending}
              onClick={() => createRoundMutation.mutate()}
            >
              <Plus className="h-4 w-4" /> Add Round
            </Button>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-foreground-muted">
            <input
              type="checkbox"
              checked={enableConversion}
              onChange={(e) => setEnableConversion(e.target.checked)}
            />
            Enable Level 6 approved vacancy conversion in this round
          </label>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-foreground-muted">
                <tr>
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Round Name</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Execute IGCVR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[...(roundsQuery.data ?? [])]
                  .sort((a, b) => b.roundNumber - a.roundNumber)
                  .map((r) => (
                  <tr key={r.publicId}>
                    <td className="py-2 pr-3 font-medium">R{r.roundNumber}</td>
                    <td className="py-2 pr-3 font-semibold">{r.roundCode}</td>
                    <td className="py-2 pr-3">{r.roundName}</td>
                    <td className="py-2 pr-3">
                      <Badge variant="default">{r.roundType}</Badge>
                    </td>
                    <td className="py-2 pr-3">
                      <Badge variant={r.status === 'PUBLISHED' ? 'success' : 'accent'}>
                        {r.status}
                      </Badge>
                    </td>
                    <td className="py-2 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={executeMutation.isPending || !selectedRankBatchId}
                          title={
                            !selectedRankBatchId
                              ? 'Select a Rank List Batch above first'
                              : `Run Trial using ${selectedBatchObj?.batchNumber ?? 'selected batch'}`
                          }
                          onClick={() => executeMutation.mutate({ roundId: r.publicId, mode: 'TRIAL' })}
                        >
                          <Eye className="h-3.5 w-3.5" /> Trial Run
                        </Button>
                        <Button
                          size="sm"
                          disabled={
                            executeMutation.isPending ||
                            !selectedRankBatchId ||
                            selectedBatchObj?.status !== 'PUBLISHED'
                          }
                          title={
                            selectedBatchObj?.status !== 'PUBLISHED'
                              ? 'Select a PUBLISHED Rank List Batch for Official Run'
                              : `Run Official Allotment using ${selectedBatchObj.batchNumber}`
                          }
                          onClick={() => executeMutation.mutate({ roundId: r.publicId, mode: 'OFFICIAL' })}
                        >
                          <Play className="h-3.5 w-3.5" /> Official Run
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

      {/* Allotment Runs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {streamCode} Allotment Runs &amp; Publication ({runsQuery.data?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-foreground-muted">
                <tr>
                  <th className="py-2 pr-3">Run #</th>
                  <th className="py-2 pr-3">Rank List Batch</th>
                  <th className="py-2 pr-3">Mode</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3 text-right">Iterations</th>
                  <th className="py-2 pr-3 text-right">Allotted / Upgraded / Unallotted</th>
                  <th className="py-2 pr-3 text-right">Seats / Vacant</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(runsQuery.data ?? []).map((run) => (
                  <tr key={run.publicId}>
                    <td className="py-2 pr-3 font-semibold">{run.runNumber}</td>
                    <td className="py-2 pr-3 text-foreground-muted">
                      {run.inputSnapshot?.rankListBatchNumber ?? 'Current Published'}
                    </td>
                    <td className="py-2 pr-3">
                      <Badge variant={run.runMode === 'OFFICIAL' ? 'accent' : 'default'}>
                        {run.runMode}
                      </Badge>
                    </td>
                    <td className="py-2 pr-3">
                      <Badge variant={run.status === 'PUBLISHED' ? 'success' : 'warning'}>
                        {run.status}
                      </Badge>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{run.iterationsExecuted}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      <strong>{run.allottedCount}</strong> / {run.upgradedCount} / {run.unallottedCount}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {run.totalSeats} / {run.vacantSeats}
                    </td>
                    <td className="py-2 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => navigate(`/allotment-runs/${run.publicId}`)}
                        >
                          View Results
                        </Button>
                        {run.runMode === 'OFFICIAL' && run.status === 'VALIDATION_PASSED' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              runActionMutation.mutate({ runId: run.publicId, action: 'submit' })
                            }
                          >
                            <Send className="h-3.5 w-3.5" /> Submit
                          </Button>
                        )}
                        {run.status === 'SUBMITTED' && (
                          <Button
                            size="sm"
                            onClick={() =>
                              runActionMutation.mutate({ runId: run.publicId, action: 'approve' })
                            }
                          >
                            Approve
                          </Button>
                        )}
                        {run.status === 'APPROVED' && (
                          <Button
                            size="sm"
                            onClick={() =>
                              runActionMutation.mutate({ runId: run.publicId, action: 'publish' })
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
    </div>
  );
}
