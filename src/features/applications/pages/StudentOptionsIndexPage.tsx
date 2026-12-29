import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Calculator,
  ListOrdered,
} from 'lucide-react';
import { applicationsApi } from '../api/applications.api';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { EmptyState } from '@/components/common/EmptyState';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

export function StudentOptionsIndexPage() {
  const optionsQuery = useQuery({
    queryKey: ['student', 'my-options-index-marks'],
    queryFn: applicationsApi.getOwnOptionsWithIndexMarks,
  });

  const groups = optionsQuery.data || [];
  const totalOptions = groups.reduce((sum, g) => sum + g.options.length, 0);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2438] via-[#17324D] to-[#124559] p-5 text-white shadow-lg shadow-slate-900/10 sm:p-7">
        <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#0F8B8D]/25 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-teal-200 ring-1 ring-white/15">
              <Calculator className="h-3.5 w-3.5" />
              Priority Order &amp; Index Calculation
            </div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Applied Options &amp; Index Marks
            </h1>
            <p className="max-w-xl text-xs text-slate-200/85 sm:text-sm">
              Review your selected college-course preferences in priority order
              along with base index, weightage, deductions, and final index marks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {groups.length > 0 && (
              <div className="rounded-xl bg-white/10 px-3.5 py-2 text-center ring-1 ring-white/15">
                <p className="text-[10px] uppercase tracking-wider text-slate-300">
                  Total Options
                </p>
                <p className="text-lg font-bold tabular-nums leading-tight">
                  {totalOptions}
                </p>
              </div>
            )}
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
        </div>
      </section>

      {optionsQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-56 w-full rounded-2xl" />
        </div>
      ) : groups.length === 0 ? (
        <Card className="rounded-2xl border-slate-200/80 shadow-sm">
          <CardContent className="p-8">
            <EmptyState
              icon={<ListOrdered className="h-5 w-5" />}
              title="No applications found"
              description="Start an admission application and select your college-course options to view your index marks here."
            />
          </CardContent>
        </Card>
      ) : (
        groups.map((group) => (
          <Card
            key={group.applicationPublicId}
            className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm"
          >
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50/90 to-white px-5 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#17324D] to-[#0F8B8D] text-white shadow-sm">
                    <Calculator className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold tracking-tight sm:text-lg">
                      {group.applicationNumber}
                    </CardTitle>
                    <CardDescription className="mt-0.5 text-xs">
                      {group.academicYear?.name || 'Academic Year'} · Route:{' '}
                      <span className="font-medium text-slate-700">
                        {group.applicationRouteCode}
                      </span>{' '}
                      · {group.options.length} applied option
                      {group.options.length === 1 ? '' : 's'}
                    </CardDescription>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      group.status === 'COMPLETED' ? 'success' : 'warning'
                    }
                  >
                    {group.status.replace(/_/g, ' ')}
                  </Badge>
                  <Link to={`/student/applications/${group.applicationPublicId}`}>
                    <Button variant="outline" size="sm" className="rounded-lg">
                      Open Application
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-5">
              {group.options.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-foreground-muted">
                  No college-course options have been saved for this application yet.
                </div>
              ) : (
                <>
                  {/* Mobile Card List (< md) */}
                  <div className="space-y-3 md:hidden">
                    {group.options.map((opt) => (
                      <div
                        key={opt.publicId}
                        className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-2.5">
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#17324D] to-[#0F8B8D] text-xs font-bold tabular-nums text-white shadow-xs">
                              #{opt.priorityOrder}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold leading-snug text-foreground">
                                {opt.course.programmeName}
                              </p>
                              <p className="font-mono text-[11px] text-foreground-muted">
                                {opt.course.programmeCode}
                              </p>
                            </div>
                          </div>
                          <Badge
                            variant={
                              opt.indexSource === 'OFFICIAL'
                                ? 'success'
                                : opt.indexSource === 'PROVISIONAL'
                                  ? 'accent'
                                  : 'muted'
                            }
                          >
                            {opt.indexSource}
                          </Badge>
                        </div>

                        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">
                            {opt.college.name} · {opt.college.district}
                          </span>
                        </p>

                        <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-lg bg-slate-50 p-2 text-center">
                          <div>
                            <p className="text-[10px] font-medium uppercase text-slate-500">
                              Base
                            </p>
                            <p className="mt-0.5 text-xs font-semibold tabular-nums text-slate-800">
                              {opt.baseIndexMark !== null
                                ? opt.baseIndexMark.toFixed(2)
                                : '—'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-medium uppercase text-slate-500">
                              Weight
                            </p>
                            <p className="mt-0.5 text-xs font-semibold tabular-nums text-emerald-700">
                              {opt.totalWeightage > 0
                                ? `+${opt.totalWeightage.toFixed(2)}`
                                : '0.00'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-medium uppercase text-slate-500">
                              Deduct
                            </p>
                            <p className="mt-0.5 text-xs font-semibold tabular-nums text-status-danger">
                              {opt.attemptDeduction > 0
                                ? `-${opt.attemptDeduction.toFixed(2)}`
                                : '0.00'}
                            </p>
                          </div>
                          <div className="rounded-md bg-primary/10 px-1 py-0.5">
                            <p className="text-[10px] font-semibold uppercase text-primary">
                              Final
                            </p>
                            <p className="mt-0.5 text-xs font-bold tabular-nums text-primary">
                              {opt.finalIndexMark !== null
                                ? opt.finalIndexMark.toFixed(2)
                                : '—'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table (>= md) */}
                  <div className="hidden overflow-x-auto rounded-xl border border-slate-200/80 md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Priority</th>
                          <th className="px-4 py-3">College &amp; Course</th>
                          <th className="px-4 py-3 text-right">Base Index</th>
                          <th className="px-4 py-3 text-right">Weightage</th>
                          <th className="px-4 py-3 text-right">Deduction</th>
                          <th className="px-4 py-3 text-right">Final Index Mark</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {group.options.map((opt) => (
                          <tr
                            key={opt.publicId}
                            className="transition-colors hover:bg-slate-50/80"
                          >
                            <td className="px-4 py-3.5">
                              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#17324D] to-[#0F8B8D] text-xs font-bold tabular-nums text-white shadow-xs">
                                {opt.priorityOrder}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-semibold text-foreground">
                                {opt.course.programmeName}{' '}
                                <span className="font-mono text-xs font-normal text-foreground-muted">
                                  ({opt.course.programmeCode})
                                </span>
                              </p>
                              <p className="mt-0.5 text-xs text-foreground-muted">
                                {opt.college.name} · {opt.college.district}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-right tabular-nums text-slate-700">
                              {opt.baseIndexMark !== null
                                ? opt.baseIndexMark.toFixed(2)
                                : '—'}
                            </td>
                            <td className="px-4 py-3.5 text-right tabular-nums text-emerald-700">
                              {opt.totalWeightage > 0
                                ? `+${opt.totalWeightage.toFixed(2)}`
                                : '0.00'}
                            </td>
                            <td className="px-4 py-3.5 text-right tabular-nums text-status-danger">
                              {opt.attemptDeduction > 0
                                ? `-${opt.attemptDeduction.toFixed(2)}`
                                : '0.00'}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <span className="inline-flex rounded-lg bg-primary/8 px-2.5 py-1 text-sm font-bold tabular-nums text-primary">
                                {opt.finalIndexMark !== null
                                  ? opt.finalIndexMark.toFixed(2)
                                  : '—'}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <Badge
                                variant={
                                  opt.indexSource === 'OFFICIAL'
                                    ? 'success'
                                    : opt.indexSource === 'PROVISIONAL'
                                      ? 'accent'
                                      : 'muted'
                                }
                              >
                                {opt.indexSource}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
