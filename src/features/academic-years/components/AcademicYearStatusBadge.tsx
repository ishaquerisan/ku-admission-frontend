import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import type { AcademicYearStatus } from '../api/academic-years.api';

const map: Record<AcademicYearStatus, { label: string; variant: BadgeVariant }> = {
  DRAFT: { label: 'Draft', variant: 'warning' },
  ACTIVE: { label: 'Active', variant: 'success' },
  CLOSED: { label: 'Closed', variant: 'default' },
  ARCHIVED: { label: 'Archived', variant: 'muted' },
};

export function AcademicYearStatusBadge({
  status,
  isCurrent,
}: {
  status: AcademicYearStatus;
  isCurrent?: boolean;
}) {
  const cfg = map[status] || { label: status, variant: 'default' };
  return (
    <div className="inline-flex items-center gap-1.5">
      <Badge variant={cfg.variant}>{cfg.label}</Badge>
      {isCurrent && <Badge variant="accent">Current</Badge>}
    </div>
  );
}
