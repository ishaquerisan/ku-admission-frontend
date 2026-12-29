import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Download,
  Filter,
  RotateCcw,
  Search,
} from 'lucide-react';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { rankListsApi } from '../api/rank-lists.api';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function RankListDetailsPage() {
  const { rankListPublicId = '' } = useParams<{ rankListPublicId: string }>();

  const [search, setSearch] = React.useState('');
  const [minRank, setMinRank] = React.useState('');
  const [maxRank, setMaxRank] = React.useState('');
  const [eligibilityFilter, setEligibilityFilter] = React.useState('');
  const [tieFilter, setTieFilter] = React.useState<'ALL' | 'TIED' | 'NON_TIED'>('ALL');
  const [entryStatusFilter, setEntryStatusFilter] = React.useState('');
  const [claimFilter, setClaimFilter] = React.useState('');
  const [pageSize, setPageSize] = React.useState<number>(50);
  const [page, setPage] = React.useState<number>(1);

  const listQuery = useQuery({
    queryKey: ['rank-list-detail', rankListPublicId],
    queryFn: () => rankListsApi.getRankList(rankListPublicId),
    enabled: Boolean(rankListPublicId),
  });

  const list = listQuery.data;
  const allEntries = React.useMemo(() => list?.entries ?? [], [list?.entries]);

  const distinctClaims = React.useMemo(() => {
    const codes = new Set<string>();
    for (const e of allEntries) {
      const claims = (e.categoryClaimSnapshot as { claims?: Array<{ code: string }> } | null)?.claims ?? [];
      for (const c of claims) {
        if (c.code) codes.add(c.code.toUpperCase());
      }
    }
    return [...codes].sort();
  }, [allEntries]);

  const filteredEntries = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const minR = minRank ? Number(minRank) : null;
    const maxR = maxRank ? Number(maxRank) : null;

    return allEntries.filter((e) => {
      if (q) {
        const appNo = (e.application?.applicationNumber ?? '').toLowerCase();
        const name = (e.application?.studentProfile?.fullName ?? '').toLowerCase();
        if (!appNo.includes(q) && !name.includes(q)) return false;
      }
      if (minR !== null && !Number.isNaN(minR) && e.rankPosition < minR) return false;
      if (maxR !== null && !Number.isNaN(maxR) && e.rankPosition > maxR) return false;
      if (eligibilityFilter && e.eligibilitySnapshot !== eligibilityFilter) return false;
      if (tieFilter === 'TIED' && !e.isTie) return false;
      if (tieFilter === 'NON_TIED' && e.isTie) return false;
      if (entryStatusFilter && e.entryStatus !== entryStatusFilter) return false;
      if (claimFilter) {
        const claims =
          (e.categoryClaimSnapshot as { claims?: Array<{ code: string }> } | null)?.claims ?? [];
        if (!claims.some((c) => c.code?.toUpperCase() === claimFilter)) return false;
      }
      return true;
    });
  }, [
    allEntries,
    search,
    minRank,
    maxRank,
    eligibilityFilter,
    tieFilter,
    entryStatusFilter,
    claimFilter,
  ]);

  React.useEffect(() => {
    setPage(1);
  }, [search, minRank, maxRank, eligibilityFilter, tieFilter, entryStatusFilter, claimFilter, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));
  const paginatedEntries = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredEntries.slice(start, start + pageSize);
  }, [filteredEntries, page, pageSize]);

  const tiedCount = React.useMemo(
    () => allEntries.filter((e) => e.isTie).length,
    [allEntries],
  );
  const highestIndex = allEntries.length > 0 ? Number(allEntries[0].finalIndexSnapshot) : null;
  const lowestIndex =
    allEntries.length > 0
      ? Number(allEntries[allEntries.length - 1].finalIndexSnapshot)
      : null;

  const hasActiveFilters = Boolean(
    search || minRank || maxRank || eligibilityFilter || tieFilter !== 'ALL' || entryStatusFilter || claimFilter,
  );

  const resetFilters = () => {
    setSearch('');
    setMinRank('');
    setMaxRank('');
    setEligibilityFilter('');
    setTieFilter('ALL');
    setEntryStatusFilter('');
    setClaimFilter('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={list ? list.rankListName : 'Rank List Entries'}
        description={
          list
            ? `Code: ${list.rankListCode} · Scope: ${list.rankingScope} · Type: ${list.category?.code || list.rankListType}`
            : 'Loading rank list details...'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to={ROUTE_PATHS.RANK_LISTS}>
              <Button variant="secondary" size="sm">
                <ArrowLeft className="h-4 w-4" /> Back to Rank Lists
              </Button>
            </Link>
            {list && (
              <Button
                size="sm"
                onClick={() => rankListsApi.downloadCsv(list.publicId, list.rankListCode)}
              >
                <Download className="h-4 w-4" /> Export CSV
              </Button>
            )}
          </div>
        }
      />

      {listQuery.isLoading ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-foreground-muted">
            Loading ranked candidates...
          </CardContent>
        </Card>
      ) : listQuery.isError ? (
        <Card>
          <CardContent className="p-6 text-sm text-status-danger">
            Failed to load rank list: {extractErrorMessage(listQuery.error)}
          </CardContent>
        </Card>
      ) : list ? (
        <>
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Total Ranked</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{allEntries.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Matching Filter</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-primary">
                  {filteredEntries.length}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Highest / Lowest Index</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {highestIndex !== null ? highestIndex.toFixed(2) : '—'}{' '}
                  <span className="text-xs font-normal text-foreground-muted">
                    / {lowestIndex !== null ? lowestIndex.toFixed(2) : '—'}
                  </span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Tied Entries</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-status-warning">
                  {tiedCount}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Seat Matrix / Status</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-lg font-semibold tabular-nums">
                    {list.seatMatrixSeats ?? '—'}
                  </span>
                  <Badge variant={list.status === 'PUBLISHED' ? 'success' : 'warning'}>
                    {list.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filter Panel */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Filter className="h-4 w-4 text-primary" />
                Filter Ranked Candidates
              </CardTitle>
              {hasActiveFilters && (
                <Button size="sm" variant="secondary" onClick={resetFilters}>
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
                </Button>
              )}
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="relative lg:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
                <Input
                  placeholder="Search Application # or Candidate Name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min={1}
                  placeholder="Rank from"
                  value={minRank}
                  onChange={(e) => setMinRank(e.target.value)}
                />
                <span className="text-xs text-foreground-muted">–</span>
                <Input
                  type="number"
                  min={1}
                  placeholder="To"
                  value={maxRank}
                  onChange={(e) => setMaxRank(e.target.value)}
                />
              </div>

              <select
                value={claimFilter}
                onChange={(e) => setClaimFilter(e.target.value)}
                className="h-9 rounded-md border border-border bg-surface px-2.5 text-xs"
              >
                <option value="">All Categories / Claims</option>
                {distinctClaims.map((code) => (
                  <option key={code} value={code}>
                    Claim: {code}
                  </option>
                ))}
              </select>

              <select
                value={tieFilter}
                onChange={(e) => setTieFilter(e.target.value as 'ALL' | 'TIED' | 'NON_TIED')}
                className="h-9 rounded-md border border-border bg-surface px-2.5 text-xs"
              >
                <option value="ALL">All Tie States</option>
                <option value="TIED">Tied Candidates Only</option>
                <option value="NON_TIED">Non-Tied Only</option>
              </select>

              <div className="flex gap-1.5">
                <select
                  value={eligibilityFilter}
                  onChange={(e) => setEligibilityFilter(e.target.value)}
                  className="h-9 flex-1 rounded-md border border-border bg-surface px-2 text-xs"
                >
                  <option value="">All Eligibility</option>
                  <option value="ELIGIBLE">ELIGIBLE</option>
                  <option value="CONDITIONALLY_ELIGIBLE">CONDITIONAL</option>
                </select>
                <select
                  value={entryStatusFilter}
                  onChange={(e) => setEntryStatusFilter(e.target.value)}
                  className="h-9 flex-1 rounded-md border border-border bg-surface px-2 text-xs"
                >
                  <option value="">All Status</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="PROVISIONAL">PROVISIONAL</option>
                  <option value="WITHHELD">WITHHELD</option>
                </select>
              </div>
            </CardContent>
          </Card>

          {/* Entries Table */}
          <Card>
            <CardContent className="p-0">
              {paginatedEntries.length === 0 ? (
                <p className="p-8 text-center text-sm text-foreground-muted">
                  No candidates match the selected filters.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border bg-slate-50 text-foreground-muted">
                      <tr>
                        <th className="px-4 py-2.5">Rank</th>
                        <th className="px-4 py-2.5">Application #</th>
                        <th className="px-4 py-2.5">Candidate Name</th>
                        <th className="px-4 py-2.5 text-right">Final Index</th>
                        <th className="px-4 py-2.5">Claims</th>
                        <th className="px-4 py-2.5">Tie</th>
                        <th className="px-4 py-2.5">Eligibility</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {paginatedEntries.map((e) => {
                        const claims =
                          (e.categoryClaimSnapshot as { claims?: Array<{ code: string }> } | null)
                            ?.claims ?? [];
                        return (
                          <tr key={e.publicId} className="hover:bg-slate-50/70">
                            <td className="px-4 py-2 font-bold tabular-nums">#{e.rankPosition}</td>
                            <td className="px-4 py-2 font-medium">
                              {e.application?.applicationNumber ?? '—'}
                            </td>
                            <td className="px-4 py-2">
                              {e.application?.studentProfile?.fullName ?? '—'}
                            </td>
                            <td className="px-4 py-2 text-right font-semibold tabular-nums">
                              {Number(e.finalIndexSnapshot).toFixed(4)}
                            </td>
                            <td className="px-4 py-2">
                              <div className="flex flex-wrap gap-1">
                                {claims.length === 0 ? (
                                  <span className="text-foreground-muted">GEN</span>
                                ) : (
                                  claims.map((c, i) => (
                                    <Badge key={i} variant="default">
                                      {c.code}
                                    </Badge>
                                  ))
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-2">
                              {e.isTie ? (
                                <Badge variant="warning">Tie Grp {e.tieGroupNumber}</Badge>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-4 py-2">{e.eligibilitySnapshot}</td>
                            <td className="px-4 py-2">
                              <Badge variant={e.entryStatus === 'ACTIVE' ? 'success' : 'default'}>
                                {e.entryStatus}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-foreground-muted">
                <div className="flex items-center gap-2">
                  <span>
                    Showing {filteredEntries.length === 0 ? 0 : (page - 1) * pageSize + 1}–
                    {Math.min(page * pageSize, filteredEntries.length)} of {filteredEntries.length}
                  </span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="h-7 rounded border border-border bg-surface px-2 text-xs"
                  >
                    <option value={25}>25 / page</option>
                    <option value={50}>50 / page</option>
                    <option value={100}>100 / page</option>
                    <option value={500}>500 / page</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span>
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
