import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Filter,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { allotmentApi, AllotmentResultRow } from '../api/allotment.api';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function AllotmentRunResultsPage() {
  const { runPublicId = '' } = useParams<{ runPublicId: string }>();
  const queryClient = useQueryClient();

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const [selectedTrace, setSelectedTrace] = React.useState<AllotmentResultRow | null>(null);

  const query = useQuery({
    queryKey: ['allotment-run-results', runPublicId],
    queryFn: () => allotmentApi.getRunResults(runPublicId),
    enabled: Boolean(runPublicId),
  });

  const runActionMutation = useMutation({
    mutationFn: (action: 'submit' | 'approve' | 'publish') => {
      if (action === 'submit') return allotmentApi.submitRun(runPublicId);
      if (action === 'approve') return allotmentApi.approveRun(runPublicId);
      return allotmentApi.publishRun(runPublicId);
    },
    onSuccess: (_, action) => {
      const labelMap = {
        submit: 'Allotment run submitted for approval.',
        approve: 'Allotment run approved successfully.',
        publish: 'Official allotment run published to students and colleges.',
      };
      toast.success(labelMap[action]);
      queryClient.invalidateQueries({ queryKey: ['allotment-run-results', runPublicId] });
      queryClient.invalidateQueries({ queryKey: ['allotment-runs'] });
      queryClient.invalidateQueries({ queryKey: ['allotment-rounds'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const run = query.data?.run;
  const allResults = React.useMemo(() => query.data?.results ?? [], [query.data?.results]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return allResults.filter((r) => {
      if (statusFilter && r.resultStatus !== statusFilter) return false;
      if (categoryFilter && r.categoryCode !== categoryFilter) return false;
      if (q) {
        const hay = `${r.application?.applicationNumber ?? ''} ${r.application?.studentProfile?.fullName ?? ''} ${r.offering?.collegeCourse?.college?.name ?? ''} ${r.offering?.collegeCourse?.course?.programmeName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allResults, search, statusFilter, categoryFilter]);

  // Reset to page 1 when filters or page size change
  React.useEffect(() => {
    setPage(1);
  }, [search, statusFilter, categoryFilter, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = React.useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const distinctCats = React.useMemo(
    () => [...new Set(allResults.map((r) => r.categoryCode).filter(Boolean) as string[])].sort(),
    [allResults],
  );

  const lifecycleSteps = [
    { key: 'VALIDATION_PASSED', label: '1. Generated & Validated' },
    { key: 'SUBMITTED', label: '2. Submitted' },
    { key: 'APPROVED', label: '3. Approved' },
    { key: 'PUBLISHED', label: '4. Published' },
  ];
  const currentStepIdx = lifecycleSteps.findIndex((s) => s.key === run?.status);

  return (
    <div className="space-y-6">
      <PageHeader
        title={run ? `Allotment Run: ${run.runNumber}` : 'Allotment Run Results'}
        description={
          run
            ? `${run.runMode === 'TRIAL' ? 'TRIAL SIMULATION — NOT OFFICIAL · ' : ''}Status: ${run.status} · ${run.iterationsExecuted} IGCVR iteration(s)`
            : 'Loading run results...'
        }
        actions={
          <Link to={ROUTE_PATHS.ALLOTMENT_WORKSPACE}>
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4" /> Back to Allotment
            </Button>
          </Link>
        }
      />

      {query.isLoading ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-foreground-muted">
            Loading allotment results and IGCVR phase trace...
          </CardContent>
        </Card>
      ) : query.isError ? (
        <Card>
          <CardContent className="p-6 text-sm text-status-danger">
            Failed to load run results: {extractErrorMessage(query.error)}
          </CardContent>
        </Card>
      ) : run ? (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Candidates</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{run.totalCandidates}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Allotted</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-status-success">
                  {run.allottedCount}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Upgraded</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-accent">
                  {run.upgradedCount}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Unallotted</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground-muted">
                  {run.unallottedCount}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Total / Vacant Seats</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {run.totalSeats} / <span className="text-status-warning">{run.vacantSeats}</span>
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Admin Approval & Publishing Governance Section */}
          <Card className={run.status === 'PUBLISHED' ? 'border-emerald-300 bg-emerald-50/30' : 'border-primary/25'}>
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Allotment Approval &amp; Publication Workflow
                  </CardTitle>
                  <p className="mt-0.5 text-xs text-foreground-muted">
                    {run.runMode === 'TRIAL'
                      ? 'This is a Trial Simulation run (preview only). Run an Official Allotment to submit, approve, and publish.'
                      : run.status === 'PUBLISHED'
                        ? 'This official allotment run is published and visible to allotted students.'
                        : 'Review candidate allotment results below, then submit, approve, and publish directly from this page.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={run.runMode === 'OFFICIAL' ? 'accent' : 'default'}>
                    {run.runMode}
                  </Badge>
                  <Badge variant={run.status === 'PUBLISHED' ? 'success' : 'warning'}>
                    {run.status}
                  </Badge>

                  {run.runMode === 'OFFICIAL' && run.status === 'VALIDATION_PASSED' && (
                    <Button
                      size="sm"
                      loading={runActionMutation.isPending}
                      onClick={() => runActionMutation.mutate('submit')}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Submit for Approval
                    </Button>
                  )}
                  {run.runMode === 'OFFICIAL' && run.status === 'SUBMITTED' && (
                    <Button
                      size="sm"
                      loading={runActionMutation.isPending}
                      onClick={() => runActionMutation.mutate('approve')}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Approve Run
                    </Button>
                  )}
                  {run.runMode === 'OFFICIAL' && run.status === 'APPROVED' && (
                    <Button
                      size="sm"
                      variant="accent"
                      loading={runActionMutation.isPending}
                      onClick={() => runActionMutation.mutate('publish')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Publish Official Allotment
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            {run.runMode === 'OFFICIAL' && (
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {lifecycleSteps.map((step, idx) => {
                    const isCompleted = currentStepIdx >= idx;
                    const isCurrent = currentStepIdx === idx;
                    return (
                      <div
                        key={step.key}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                          isCompleted
                            ? isCurrent
                              ? 'border-teal-400 bg-teal-50 text-teal-900'
                              : 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-400'
                        }`}
                      >
                        {step.label}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            )}
          </Card>

          {/* Filter Panel */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Filter className="h-4 w-4 text-primary" /> Filter Candidate Allotments ({filtered.length})
                </CardTitle>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-foreground-muted">Rows per page:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="h-8 rounded-md border border-border bg-surface px-2 text-xs font-medium"
                  >
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
                <Input
                  placeholder="Search Application #, Name, College, Course..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-md border border-border bg-surface px-2.5 text-xs"
              >
                <option value="">All Result Statuses</option>
                <option value="ALLOTTED">ALLOTTED</option>
                <option value="UPGRADED">UPGRADED</option>
                <option value="RETAINED">RETAINED</option>
                <option value="UNALLOTTED">UNALLOTTED</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 rounded-md border border-border bg-surface px-2.5 text-xs"
              >
                <option value="">All Seat Pools</option>
                {distinctCats.map((c) => (
                  <option key={c} value={c}>
                    Pool: {c}
                  </option>
                ))}
              </select>
            </CardContent>
          </Card>

          {/* Candidate Results Table with Pagination */}
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border bg-slate-50 text-foreground-muted">
                    <tr>
                      <th className="px-4 py-2.5">Application #</th>
                      <th className="px-4 py-2.5">Candidate</th>
                      <th className="px-4 py-2.5">Allotted College &amp; Programme</th>
                      <th className="px-4 py-2.5">Priority</th>
                      <th className="px-4 py-2.5">Pool</th>
                      <th className="px-4 py-2.5">Rank Used</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Explain</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {paginatedRows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-foreground-muted">
                          No candidate allotment results match the current filters.
                        </td>
                      </tr>
                    ) : (
                      paginatedRows.map((r) => (
                        <tr key={r.publicId}>
                          <td className="px-4 py-2 font-medium">
                            {r.application?.applicationNumber ?? '—'}
                          </td>
                          <td className="px-4 py-2">
                            {r.application?.studentProfile?.fullName ?? '—'}
                          </td>
                          <td className="px-4 py-2">
                            {r.offering?.collegeCourse
                              ? `${r.offering.collegeCourse.college?.name} — ${r.offering.collegeCourse.course?.programmeName}`
                              : '—'}
                          </td>
                          <td className="px-4 py-2">
                            {r.allottedPriority ? `P${r.allottedPriority}` : '—'}
                          </td>
                          <td className="px-4 py-2">
                            {r.categoryCode ? <Badge variant="accent">{r.categoryCode}</Badge> : '—'}
                          </td>
                          <td className="px-4 py-2 tabular-nums">
                            {r.rankUsed ? `#${r.rankUsed} (${r.rankListTypeUsed})` : '—'}
                          </td>
                          <td className="px-4 py-2">
                            <Badge
                              variant={
                                r.resultStatus === 'UNALLOTTED'
                                  ? 'default'
                                  : r.resultStatus === 'UPGRADED'
                                    ? 'accent'
                                    : 'success'
                              }
                            >
                              {r.resultStatus}
                            </Badge>
                          </td>
                          <td className="px-4 py-2 text-right">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => setSelectedTrace(r)}
                            >
                              Trace
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                meta={{
                  page: safePage,
                  limit: pageSize,
                  totalItems: filtered.length,
                  totalPages,
                }}
                onPageChange={setPage}
              />
            </CardContent>
          </Card>

          {/* Decision Trace Inspector */}
          {selectedTrace && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm">
                  Candidate Decision Trace — {selectedTrace.application?.applicationNumber}
                </CardTitle>
                <Button size="sm" variant="secondary" onClick={() => setSelectedTrace(null)}>
                  Close
                </Button>
              </CardHeader>
              <CardContent>
                <pre className="overflow-x-auto rounded bg-slate-950 p-4 text-xs text-slate-100">
                  {JSON.stringify(selectedTrace.decisionTrace, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}
        </>
      ) : null}
    </div>
  );
}
