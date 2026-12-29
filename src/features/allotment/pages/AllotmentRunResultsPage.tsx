import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Filter, Search } from 'lucide-react';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { allotmentApi, AllotmentResultRow } from '../api/allotment.api';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function AllotmentRunResultsPage() {
  const { runPublicId = '' } = useParams<{ runPublicId: string }>();

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState('');
  const [selectedTrace, setSelectedTrace] = React.useState<AllotmentResultRow | null>(null);

  const query = useQuery({
    queryKey: ['allotment-run-results', runPublicId],
    queryFn: () => allotmentApi.getRunResults(runPublicId),
    enabled: Boolean(runPublicId),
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

  const distinctCats = React.useMemo(
    () => [...new Set(allResults.map((r) => r.categoryCode).filter(Boolean) as string[])].sort(),
    [allResults],
  );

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
                <p className="mt-1 text-2xl font-semibold">{run.totalCandidates}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Allotted</p>
                <p className="mt-1 text-2xl font-semibold text-status-success">{run.allottedCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Upgraded</p>
                <p className="mt-1 text-2xl font-semibold text-accent">{run.upgradedCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Unallotted</p>
                <p className="mt-1 text-2xl font-semibold text-foreground-muted">{run.unallottedCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Total / Vacant Seats</p>
                <p className="mt-1 text-xl font-semibold">
                  {run.totalSeats} / <span className="text-status-warning">{run.vacantSeats}</span>
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Filter Panel */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Filter className="h-4 w-4 text-primary" /> Filter Candidate Allotments ({filtered.length})
              </CardTitle>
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

          {/* Candidate Results Table */}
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
                    {filtered.map((r) => (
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
                    ))}
                  </tbody>
                </table>
              </div>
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
