import * as React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTE_PATHS } from './route-paths';
import {
  getPortalHomePath,
  getPortalKind,
  hasPermission,
} from '@/lib/permissions';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission?: string;
  requiredAnyPermissions?: string[];
  allowedPortals?: Array<'admin' | 'college' | 'student'>;
}

export function ProtectedRoute({
  children,
  requiredPermission,
  requiredAnyPermissions,
  allowedPortals,
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-foreground-muted">
            Verifying portal session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTE_PATHS.LOGIN}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  if (allowedPortals && allowedPortals.length > 0) {
    const portal = getPortalKind(user);
    if (!allowedPortals.includes(portal)) {
      return <Navigate to={getPortalHomePath(user)} replace />;
    }
  }

  const missingSingle =
    requiredPermission && !hasPermission(user, requiredPermission);
  const missingAny =
    requiredAnyPermissions &&
    requiredAnyPermissions.length > 0 &&
    !requiredAnyPermissions.some((p) => hasPermission(user, p));

  if (missingSingle || missingAny) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-status-warning">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">
          Access Restricted
        </h2>
        <p className="mt-1 max-w-md text-sm text-foreground-muted">
          Your current role does not include permission to view this section.
          Contact the university administrator if you require access.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
