import * as React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Award,
  Building2,
  CalendarClock,
  Filter,
  Info,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { rankListsApi } from '../api/rank-lists.api';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { formatDateTimeIST } from '@/lib/formatters';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

export function StudentRankListsPage() {
  const rankListsQuery = useQuery({
    queryKey: ['student', 'my-rank-lists'],
    queryFn: rankListsApi.getStudentMyRankLists,
  });

  const [searchText, setSearchText] = React.useState('');
  const [collegeFilter, setCollegeFilter] = React.useState('');
  const [courseFilter, setCourseFilter] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState('');

  const rows = React.useMemo(
    () => rankListsQuery.data || [],
    [rankListsQuery.data],
  );

  const collegeOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rows) {
      const cols =
        r.appliedColleges && r.appliedColleges.length > 0
          ? r.appliedColleges
          : r.college
            ? [r.college]
            : [];
      for (const c of cols) {
        if (!map.has(c.publicId)) map.set(c.publicId, c.name);
      }
    }
    return Array.from(map.entries())
      .map(([publicId, name]) => ({ publicId, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  const courseOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rows) {
      if (r.course && !map.has(r.course.publicId)) {
        map.set(
          r.course.publicId,
          `${r.course.programmeName} (${r.course.programmeCode})`,
        );
      }
    }
    return Array.from(map.entries())
      .map(([publicId, label]) => ({ publicId, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [rows]);

  const categoryOptions = React.useMemo(() => {
    return Array.from(new Set(rows.map((r) => r.category))).sort();
  }, [rows]);

  const deferredSearchText = React.useDeferredValue(searchText);
  const filteredRows = React.useMemo(() => {
    const q = deferredSearchText.trim().toLowerCase();
    return rows.filter((row) => {
      if (courseFilter && row.course?.publicId !== courseFilter) return false;
      if (categoryFilter && row.category !== categoryFilter) return false;
      if (collegeFilter) {
        const cols =
          row.appliedColleges && row.appliedColleges.length > 0
            ? row.appliedColleges
            : row.college
              ? [row.college]
              : [];
        if (!cols.some((c) => c.publicId === collegeFilter)) return false;
      }
      if (q) {
        const colsText = (row.appliedColleges || [])
          .map((c) => `${c.name} ${c.collegeCode} ${c.district || ''}`)
          .join(' ');
        const hay = `${row.course?.programmeName || ''} ${row.course?.programmeCode || ''} ${row.college?.name || ''} ${colsText} ${row.rankListName} ${row.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, deferredSearchText, collegeFilter, courseFilter, categoryFilter]);

  const hasActiveFilters = Boolean(
    searchText.trim() || collegeFilter || courseFilter || categoryFilter,
  );

  const bestRank =
    rows.length > 0 ? Math.min(...rows.map((r) => r.rankPosition)) : null;
  const highestIndex =
    rows.length > 0 ? Math.max(...rows.map((r) => r.finalIndex)) : null;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2438] via-[#17324D] to-[#124559] p-5 text-white shadow-lg shadow-slate-900/10 sm:p-7">
        <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#0F8B8D]/25 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-teal-200 ring-1 ring-white/15">
              <Trophy className="h-3.5 w-3.5" />
              Official Merit &amp; Category Standing
            </div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              My Published Rank Lists
            </h1>
            <p className="max-w-xl text-xs text-slate-200/85 sm:text-sm">
              Track your published merit and reservation category rank positions
              across your applied colleges and programmes.
            </p>
          </div>
          <Link to={ROUTE_PATHS.STUDENT_HOME}>
            <Button
              variant="outline"
              size="sm"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </Button>
          </Link>
        </div>
      </section>

      {rankListsQuery.isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : rows.length === 0 ? (
        <Card className="rounded-2xl border-slate-200/80 shadow-sm">
          <CardContent className="p-8">
            <EmptyState
              icon={<Trophy className="h-5 w-5" />}
              title="No published rank list entries yet"
              description="Your rank positions will appear here once the university publishes the official rank lists for your applied programmes."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* KPI Stat Cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <Card className="rounded-2xl border-slate-200/80 shadow-sm">
              <CardContent className="flex items-center justify-between p-4 sm:p-5">
                <div>
                  <p className="text-xs font-medium text-foreground-muted">
                    Published Rank Lists
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                    {rows.length}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#17324D] to-[#3B82B8] text-white shadow-sm">
                  <Trophy className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-slate-200/80 shadow-sm">
              <CardContent className="flex items-center justify-between p-4 sm:p-5">
                <div>
                  <p className="text-xs font-medium text-foreground-muted">
                    Best Rank Position
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-primary">
                    #{bestRank}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F8B8D] to-teal-500 text-white shadow-sm">
                  <Award className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-slate-200/80 shadow-sm">
              <CardContent className="flex items-center justify-between p-4 sm:p-5">
                <div>
                  <p className="text-xs font-medium text-foreground-muted">
                    Highest Index Mark
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
                    {highestIndex !== null ? highestIndex.toFixed(2) : '—'}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-500 text-white shadow-sm">
                  <Sparkles className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 text-xs text-slate-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-secondaryAccent" />
            <p className="leading-relaxed">{rows[0].disclaimer}</p>
          </div>

          <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm">
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50/90 to-white px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base font-bold sm:text-lg">
                  <Trophy className="h-4 w-4 text-primary" />
                  Rank Positions (
                  {hasActiveFilters
                    ? `${filteredRows.length} of ${rows.length}`
                    : rows.length}
                  )
                </CardTitle>
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSearchText('');
                      setCollegeFilter('');
                      setCourseFilter('');
                      setCategoryFilter('');
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4 p-4 sm:p-5">
              {/* Filters Toolbar */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <Filter className="h-3.5 w-3.5" />
                  Filter Rank Positions
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Search college, course..."
                      className="h-9.5 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-foreground shadow-2xs transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                    />
                  </div>
                  <select
                    value={collegeFilter}
                    onChange={(e) => setCollegeFilter(e.target.value)}
                    className="h-9.5 rounded-lg border border-slate-200 bg-white px-3 text-sm text-foreground shadow-2xs transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                  >
                    <option value="">All Colleges</option>
                    {collegeOptions.map((c) => (
                      <option key={c.publicId} value={c.publicId}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={courseFilter}
                    onChange={(e) => setCourseFilter(e.target.value)}
                    className="h-9.5 rounded-lg border border-slate-200 bg-white px-3 text-sm text-foreground shadow-2xs transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                  >
                    <option value="">All Courses</option>
                    {courseOptions.map((c) => (
                      <option key={c.publicId} value={c.publicId}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="h-9.5 rounded-lg border border-slate-200 bg-white px-3 text-sm text-foreground shadow-2xs transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                  >
                    <option value="">All Categories</option>
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredRows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-sm text-foreground-muted">
                  No rank positions match your current filter.
                </div>
              ) : (
                <>
                  {/* Mobile Stacked Cards (< md) */}
                  <div className="space-y-3 md:hidden">
                    {filteredRows.map((row) => {
                      const collegesToShow: Array<{
                        publicId: string;
                        collegeCode: string;
                        name: string;
                        district?: string;
                        priorityOrder?: number;
                      }> =
                        row.appliedColleges && row.appliedColleges.length > 0
                          ? row.appliedColleges
                          : row.college
                            ? [row.college]
                            : [];
                      return (
                        <div
                          key={`${row.rankListPublicId}-${row.applicationNumber}`}
                          className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="inline-flex min-w-10 items-center justify-center rounded-lg bg-gradient-to-br from-[#17324D] to-[#0F8B8D] px-2.5 py-1 font-mono text-sm font-bold text-white shadow-xs">
                                #{row.rankPosition}
                              </span>
                              {row.isTie && <Badge variant="warning">TIE</Badge>}
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                                Final Index
                              </p>
                              <p className="text-sm font-bold tabular-nums text-primary">
                                {row.finalIndex.toFixed(2)}
                              </p>
                            </div>
                          </div>

                          <div className="mt-2.5">
                            <p className="text-sm font-semibold leading-snug text-foreground">
                              {row.course?.programmeName || '—'}{' '}
                              {row.course?.programmeCode && (
                                <span className="font-mono text-[11px] font-normal text-foreground-muted">
                                  ({row.course.programmeCode})
                                </span>
                              )}
                            </p>
                            {collegesToShow.length === 0 ? (
                              <p className="mt-1 text-xs text-foreground-muted">
                                University-wide
                              </p>
                            ) : (
                              <div className="mt-1.5 space-y-1">
                                {collegesToShow.map((col) => (
                                  <p
                                    key={col.publicId}
                                    className="flex items-start gap-1.5 text-xs text-slate-600"
                                  >
                                    <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                                    <span>
                                      {col.priorityOrder ? (
                                        <span className="mr-1.5 font-semibold text-primary">
                                          Option #{col.priorityOrder}
                                        </span>
                                      ) : null}
                                      {col.name}
                                      {col.district ? ` · ${col.district}` : ''}
                                    </span>
                                  </p>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                            <div className="flex flex-wrap items-center gap-1">
                              <Badge variant="default">{row.category}</Badge>
                              <Badge variant="muted">{row.rankListType}</Badge>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] tabular-nums text-slate-500">
                              <CalendarClock className="h-3 w-3" />
                              {row.publishedAt
                                ? formatDateTimeIST(row.publishedAt)
                                : '—'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table (>= md) */}
                  <div className="hidden overflow-x-auto rounded-xl border border-slate-200/80 md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Rank</th>
                          <th className="px-4 py-3">College &amp; Course</th>
                          <th className="px-4 py-3">Rank List &amp; Category</th>
                          <th className="px-4 py-3 text-right">Final Index</th>
                          <th className="px-4 py-3">Published At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {filteredRows.map((row) => {
                          const collegesToShow: Array<{
                            publicId: string;
                            collegeCode: string;
                            name: string;
                            district?: string;
                            priorityOrder?: number;
                          }> =
                            row.appliedColleges && row.appliedColleges.length > 0
                              ? row.appliedColleges
                              : row.college
                                ? [row.college]
                                : [];
                          return (
                            <tr
                              key={`${row.rankListPublicId}-${row.applicationNumber}`}
                              className="transition-colors hover:bg-slate-50/80"
                            >
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="inline-flex min-w-10 items-center justify-center rounded-lg bg-primary/10 px-2.5 py-1 font-mono text-sm font-bold text-primary">
                                    #{row.rankPosition}
                                  </span>
                                  {row.isTie && <Badge variant="warning">TIE</Badge>}
                                </div>
                              </td>
                              <td className="px-4 py-3.5">
                                <p className="font-semibold text-foreground">
                                  {row.course?.programmeName || '—'}{' '}
                                  {row.course?.programmeCode && (
                                    <span className="font-mono text-xs font-normal text-foreground-muted">
                                      ({row.course.programmeCode})
                                    </span>
                                  )}
                                </p>
                                {collegesToShow.length === 0 ? (
                                  <p className="mt-0.5 text-xs text-foreground-muted">
                                    University-wide
                                  </p>
                                ) : (
                                  <div className="mt-0.5 space-y-0.5">
                                    {collegesToShow.map((col) => (
                                      <p
                                        key={col.publicId}
                                        className="text-xs text-foreground-muted"
                                      >
                                        {col.priorityOrder ? (
                                          <span className="mr-1.5 font-semibold text-primary">
                                            Option #{col.priorityOrder}
                                          </span>
                                        ) : null}
                                        {col.name}
                                        {col.district ? ` · ${col.district}` : ''}
                                      </p>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <p className="font-medium text-foreground">
                                  {row.rankListName}
                                </p>
                                <div className="mt-1 flex flex-wrap gap-1">
                                  <Badge variant="default">{row.category}</Badge>
                                  <Badge variant="muted">{row.rankListType}</Badge>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <span className="inline-flex rounded-lg bg-primary/8 px-2.5 py-1 text-sm font-bold tabular-nums text-primary">
                                  {row.finalIndex.toFixed(2)}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-xs tabular-nums text-foreground-muted">
                                {row.publishedAt
                                  ? formatDateTimeIST(row.publishedAt)
                                  : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
