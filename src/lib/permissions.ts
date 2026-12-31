import type { AuthUser } from '@/types/auth';
import { PERMISSIONS, ROLE_CODES } from '@/constants/permissions';
import { ROUTE_PATHS } from '@/app/router/route-paths';

export function hasPermission(
  user: AuthUser | null | undefined,
  permission: string,
): boolean {
  if (!user) return false;
  return user.permissions.includes(permission);
}

function hasRole(
  user: AuthUser | null | undefined,
  roleCode: string,
): boolean {
  if (!user) return false;
  return user.roles.some((r) => r.code === roleCode);
}

export function isSuperAdmin(user: AuthUser | null | undefined): boolean {
  return hasRole(user, ROLE_CODES.SUPER_ADMIN);
}

export function isSectionStaffOnly(user: AuthUser | null | undefined): boolean {
  if (!user) return false;
  const roleCodes = new Set(user.roles.map((r) => r.code));
  return (
    roleCodes.has(ROLE_CODES.SECTION_STAFF) &&
    !roleCodes.has(ROLE_CODES.SUPER_ADMIN) &&
    !roleCodes.has(ROLE_CODES.UNIVERSITY_ADMIN)
  );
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
  if (isSectionStaffOnly(user)) {
    if (hasPermission(user, PERMISSIONS.SECTION_STATISTICS_VIEW)) {
      return `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=overview`;
    }
    if (hasPermission(user, PERMISSIONS.SECTION_STUDENTS_VIEW)) {
      return `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=students`;
    }
    if (hasPermission(user, PERMISSIONS.APPLICATIONS_READ)) {
      return ROUTE_PATHS.ADMIN_APPLICATIONS;
    }
    if (hasPermission(user, PERMISSIONS.SECTION_CORRECTIONS_PROCESS)) {
      return `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=corrections`;
    }
    if (hasPermission(user, PERMISSIONS.SECTION_REFUNDS_VIEW)) {
      return `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=refunds`;
    }
    if (hasPermission(user, PERMISSIONS.COLLEGES_READ)) {
      return ROUTE_PATHS.COLLEGES;
    }
    if (hasPermission(user, PERMISSIONS.COURSES_READ)) {
      return ROUTE_PATHS.COURSES;
    }
    if (hasPermission(user, PERMISSIONS.COLLEGE_COURSE_OFFERINGS_READ)) {
      return ROUTE_PATHS.COLLEGE_COURSE_OFFERINGS;
    }
    if (hasPermission(user, PERMISSIONS.SECTION_TRIAL_REGISTRATION_MANAGE)) {
      return `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=trial`;
    }
    if (hasPermission(user, PERMISSIONS.SECTION_MEMOS_ISSUE)) {
      return `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=memos`;
    }
    if (hasPermission(user, PERMISSIONS.DEFECT_MEMO_VIEW)) {
      return `${ROUTE_PATHS.ADMISSION_CONFIRMATION}?tab=defects`;
    }
    if (hasPermission(user, PERMISSIONS.SEAT_MATRIX_VIEW)) {
      return ROUTE_PATHS.SEAT_MATRIX_WORKSPACE;
    }
    if (
      hasPermission(user, PERMISSIONS.COLLEGE_VACANCY_VIEW) ||
      hasPermission(user, PERMISSIONS.COLLEGE_SPOT_ADMISSION_MANAGE) ||
      hasPermission(user, PERMISSIONS.COLLEGE_STUDENTS_VIEW)
    ) {
      return ROUTE_PATHS.COLLEGE_OPERATIONS;
    }
    if (hasPermission(user, PERMISSIONS.COLLEGE_MESSAGES_MANAGE)) {
      return ROUTE_PATHS.SECTION_MESSAGES;
    }
    if (hasPermission(user, PERMISSIONS.DASHBOARD_READ)) {
      return ROUTE_PATHS.DASHBOARD;
    }
    return ROUTE_PATHS.PROFILE;
  }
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
