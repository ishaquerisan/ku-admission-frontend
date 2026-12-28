import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import type { UserStatus } from '@/types/auth';

const statusConfig: Record<UserStatus, { label: string; variant: BadgeVariant }> = {
  ACTIVE: { label: 'Active', variant: 'success' },
  INACTIVE: { label: 'Inactive', variant: 'muted' },
  LOCKED: { label: 'Locked', variant: 'danger' },
  PENDING: { label: 'Pending', variant: 'warning' },
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const cfg = statusConfig[status] || { label: status, variant: 'default' };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
