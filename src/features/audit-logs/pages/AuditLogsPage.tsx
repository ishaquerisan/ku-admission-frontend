import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, ScrollText, Search } from 'lucide-react';
import { auditLogsApi, type AuditLogRecord } from '../api/audit-logs.api';
import { formatDateTimeIST } from '@/lib/formatters';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { TableSkeleton } from '@/components/ui/Skeleton';

export function AuditLogsPage() {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [moduleFilter, setModuleFilter] = React.useState('');
  const [outcomeFilter, setOutcomeFilter] = React.useState('');
  const [fromDate, setFromDate] = React.useState('');
  const [toDate, setToDate] = React.useState('');
  const [selectedLog, setSelectedLog] = React.useState<AuditLogRecord | null>(
    null,
  );

  const logsQuery = useQuery({
    queryKey: [
      'audit-logs',
      { page, search, module: moduleFilter, outcome: outcomeFilter, fromDate, toDate },
    ],
    queryFn: () =>
      auditLogsApi.list({
        page,
        limit: 20,
        search: search.trim() || undefined,
        module: moduleFilter || undefined,
        outcome: outcomeFilter || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
  });

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        description="Append-only security and administrative trail. Sensitive secrets and credentials are automatically redacted."
      />

      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-border p-4 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search action, module, or resource ID..."
              className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by module"
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm md:col-span-2"
          >
            <option value="">All Modules</option>
            <option value="auth">Authentication</option>
            <option value="users">Users</option>
            <option value="roles">Roles</option>
            <option value="academic_years">Academic Years</option>
            <option value="system_settings">System Settings</option>
          </select>

          <select
            aria-label="Filter by outcome"
            value={outcomeFilter}
            onChange={(e) => {
              setOutcomeFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm md:col-span-2"
          >
            <option value="">All Outcomes</option>
            <option value="SUCCESS">Success</option>
            <option value="FAILURE">Failure</option>
          </select>

          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-2.5 text-sm md:col-span-2"
          />

          <input
            type="date"
            aria-label="To date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-2.5 text-sm md:col-span-2"
          />
        </div>

        {logsQuery.isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : logsQuery.isError ? (
          <div className="p-4">
            <ErrorState
              message="Unable to load audit logs."
              onRetry={() => logsQuery.refetch()}
            />
          </div>
        ) : !logsQuery.data || logsQuery.data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<ScrollText className="h-5 w-5" />}
              title="No matching audit events"
              description="Adjust your filters or date range to inspect recorded system events."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">Timestamp (IST)</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Module</th>
                    <th className="px-4 py-3">Outcome</th>
                    <th className="px-4 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logsQuery.data.items.map((log) => (
                    <tr key={log.publicId} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-foreground-muted">
                        {formatDateTimeIST(log.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        {log.actor ? (
                          <div>
                            <p className="font-medium text-foreground">
                              {log.actor.fullName}
                            </p>
                            <p className="text-xs text-foreground-muted">
                              {log.actor.email || log.actor.publicId}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-foreground-muted">
                            System / Unauthenticated
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground">
                        {log.action}
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-foreground-muted">
                        {log.module.replace(/_/g, ' ')}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            log.outcome === 'SUCCESS' ? 'success' : 'danger'
                          }
                        >
                          {log.outcome}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedLog(log)}
                        >
                          <Eye className="h-4 w-4" />
                          Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              meta={logsQuery.data.meta}
              onPageChange={(next) => setPage(next)}
            />
          </>
        )}
      </Card>

      <Drawer
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title="Audit Event Details"
        description={
          selectedLog ? `Event ID: ${selectedLog.publicId}` : undefined
        }
      >
        {selectedLog && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-md border border-border bg-slate-50 p-3.5 text-xs">
              <div>
                <p className="text-foreground-muted">Action</p>
                <p className="mt-0.5 font-mono font-semibold text-foreground">
                  {selectedLog.action}
                </p>
              </div>
              <div>
                <p className="text-foreground-muted">Outcome</p>
                <div className="mt-0.5">
                  <Badge
                    variant={
                      selectedLog.outcome === 'SUCCESS' ? 'success' : 'danger'
                    }
                  >
                    {selectedLog.outcome}
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-foreground-muted">Module</p>
                <p className="mt-0.5 font-medium text-foreground">
                  {selectedLog.module}
                </p>
              </div>
              <div>
                <p className="text-foreground-muted">Resource Type</p>
                <p className="mt-0.5 font-medium text-foreground">
                  {selectedLog.resourceType}
                </p>
              </div>
              <div>
                <p className="text-foreground-muted">Timestamp (IST)</p>
                <p className="mt-0.5 tabular-nums text-foreground">
                  {formatDateTimeIST(selectedLog.createdAt)}
                </p>
              </div>
              <div>
                <p className="text-foreground-muted">IP Address</p>
                <p className="mt-0.5 font-mono text-foreground">
                  {selectedLog.ipAddress || '—'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-foreground-muted">Request Correlation ID</p>
                <p className="mt-0.5 font-mono text-foreground">
                  {selectedLog.requestId || '—'}
                </p>
              </div>
              {selectedLog.resourcePublicId && (
                <div className="col-span-2">
                  <p className="text-foreground-muted">Resource Public ID</p>
                  <p className="mt-0.5 font-mono text-foreground">
                    {selectedLog.resourcePublicId}
                  </p>
                </div>
              )}
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                Safe Change Summary
              </p>
              <pre className="overflow-x-auto rounded-md border border-border bg-slate-900 p-3.5 text-xs text-slate-100">
                {selectedLog.summary
                  ? JSON.stringify(selectedLog.summary, null, 2)
                  : 'No additional summary payload recorded.'}
              </pre>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
