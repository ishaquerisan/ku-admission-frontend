import type { AuthUser } from '@/types/auth';
import { ROLE_CODES } from '@/constants/permissions';
import { ROUTE_PATHS } from '@/app/router/route-paths';

export function hasPermission(
  user: AuthUser | null | undefined,
  permission: string,
): boolean {
  if (!user) return false;
  return user.permissions.includes(permission);
}

export function hasAnyPermission(
  user: AuthUser | null | undefined,
  permissions: string[],
): boolean {
  if (!user) return false;
  return permissions.some((p) => user.permissions.includes(p));
}

export function hasRole(
  user: AuthUser | null | undefined,
  roleCode: string,
): boolean {
  if (!user) return false;
  return user.roles.some((r) => r.code === roleCode);
}

export function isSuperAdmin(user: AuthUser | null | undefined): boolean {
  return hasRole(user, ROLE_CODES.SUPER_ADMIN);
}

export function getPortalKind(
  user: AuthUser | null | undefined,
): 'admin' | 'college' | 'student' {
  if (!user) return 'admin';
  const roleCodes = new Set(user.roles.map((r) => r.code));
  if (
    roleCodes.has(ROLE_CODES.SUPER_ADMIN) ||
    roleCodes.has(ROLE_CODES.UNIVERSITY_ADMIN) ||
    roleCodes.has(ROLE_CODES.SECTION_STAFF)
  ) {
    return 'admin';
  }
  if (
    roleCodes.has(ROLE_CODES.COLLEGE_ADMIN) ||
    roleCodes.has(ROLE_CODES.COLLEGE_STAFF)
  ) {
    return 'college';
  }
  if (roleCodes.has(ROLE_CODES.STUDENT)) {
    return 'student';
  }
  return 'admin';
}

export function getPortalHomePath(user: AuthUser | null | undefined): string {
  const portal = getPortalKind(user);
  if (portal === 'college') return ROUTE_PATHS.COLLEGE_HOME;
  if (portal === 'student') return ROUTE_PATHS.STUDENT_HOME;
  return ROUTE_PATHS.DASHBOARD;
}

export function isPathAllowedForPortal(
  path: string,
  portal: 'admin' | 'college' | 'student',
): boolean {
  if (portal === 'student') {
    return path === ROUTE_PATHS.STUDENT_HOME || path.startsWith(`${ROUTE_PATHS.STUDENT_HOME}/`);
  }
  if (portal === 'college') {
    return path === ROUTE_PATHS.COLLEGE_HOME || path.startsWith(`${ROUTE_PATHS.COLLEGE_HOME}/`);
  }
  return (
    path !== ROUTE_PATHS.STUDENT_HOME &&
    !path.startsWith(`${ROUTE_PATHS.STUDENT_HOME}/`) &&
    path !== ROUTE_PATHS.COLLEGE_HOME &&
    !path.startsWith(`${ROUTE_PATHS.COLLEGE_HOME}/`)
  );
}
