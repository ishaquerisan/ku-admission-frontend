import * as React from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BookMarked,
  BookOpen,
  Building,
  Building2,
  Calculator,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Eye,
  FolderKanban,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Link2,
  ListChecks,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  ShieldCheck,
  Tags,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { dashboardApi } from '@/features/dashboard/api/dashboard.api';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        to: ROUTE_PATHS.DASHBOARD,
        icon: LayoutDashboard,
        permission: PERMISSIONS.DASHBOARD_READ,
      },
    ],
  },
  {
    title: 'User & Access',
    items: [
      {
        label: 'Users',
        to: ROUTE_PATHS.USERS,
        icon: Users,
        permission: PERMISSIONS.USERS_READ,
      },
      {
        label: 'Roles & Permissions',
        to: ROUTE_PATHS.ROLES,
        icon: ShieldCheck,
        permission: PERMISSIONS.ROLES_READ,
      },
    ],
  },
  {
    title: 'Institution',
    items: [
      {
        label: 'University Profile',
        to: ROUTE_PATHS.UNIVERSITY_PROFILE,
        icon: Building,
        permission: PERMISSIONS.UNIVERSITY_PROFILE_READ,
      },
      {
        label: 'Colleges',
        to: ROUTE_PATHS.COLLEGES,
        icon: Building2,
        permission: PERMISSIONS.COLLEGES_READ,
      },
      {
        label: 'College Types',
        to: ROUTE_PATHS.COLLEGE_TYPES,
        icon: Tags,
        permission: PERMISSIONS.COLLEGE_TYPES_MANAGE,
      },
      {
        label: 'Management Types',
        to: ROUTE_PATHS.MANAGEMENT_TYPES,
        icon: FolderKanban,
        permission: PERMISSIONS.MANAGEMENT_TYPES_MANAGE,
      },
    ],
  },
  {
    title: 'Academic Setup',
    items: [
      {
        label: 'Academic Years',
        to: ROUTE_PATHS.ACADEMIC_YEARS,
        icon: CalendarRange,
        permission: PERMISSIONS.ACADEMIC_YEARS_READ,
      },
      {
        label: 'Programme Categories',
        to: ROUTE_PATHS.PROGRAMME_CATEGORIES,
        icon: Layers,
        permission: PERMISSIONS.COURSES_READ,
      },
      {
        label: 'Courses / Programmes',
        to: ROUTE_PATHS.COURSES,
        icon: BookOpen,
        permission: PERMISSIONS.COURSES_READ,
      },
      {
        label: 'College-Course Offerings',
        to: ROUTE_PATHS.COLLEGE_COURSE_OFFERINGS,
        icon: Link2,
        permission: PERMISSIONS.COLLEGE_COURSE_OFFERINGS_READ,
      },
    ],
  },
  {
    title: 'Academic Configuration',
    items: [
      {
        label: 'Education Boards',
        to: ROUTE_PATHS.EDUCATION_BOARDS,
        icon: GraduationCap,
        permission: PERMISSIONS.EDUCATION_BOARDS_READ,
      },
      {
        label: 'Streams',
        to: ROUTE_PATHS.ACADEMIC_STREAMS,
        icon: Layers,
        permission: PERMISSIONS.ACADEMIC_STREAMS_READ,
      },
      {
        label: 'Subject Master',
        to: ROUTE_PATHS.ACADEMIC_SUBJECTS,
        icon: BookMarked,
        permission: PERMISSIONS.ACADEMIC_SUBJECTS_READ,
      },
      {
        label: 'Board-Stream Subjects',
        to: ROUTE_PATHS.BOARD_STREAM_SUBJECTS,
        icon: Link2,
        permission: PERMISSIONS.BOARD_STREAM_SUBJECTS_READ,
      },
      {
        label: 'Student Config Preview',
        to: ROUTE_PATHS.STUDENT_CONFIG_PREVIEW,
        icon: Eye,
        permission: PERMISSIONS.ADMISSION_CONFIG_READ_PUBLIC,
      },
    ],
  },
  {
    title: 'Admissions',
    items: [
      {
        label: 'Applications',
        to: ROUTE_PATHS.ADMIN_APPLICATIONS,
        icon: ScrollText,
        permission: PERMISSIONS.APPLICATIONS_READ,
      },
      {
        label: 'Eligibility Rules',
        to: ROUTE_PATHS.COURSE_ELIGIBILITY_RULES,
        icon: ShieldCheck,
        permission: PERMISSIONS.ELIGIBILITY_RULES_READ,
      },
      {
        label: 'Course Index Rules',
        to: ROUTE_PATHS.INDEX_CALCULATION_RULES,
        icon: Calculator,
        permission: PERMISSIONS.ELIGIBILITY_RULES_READ,
      },
      {
        label: 'Index Mark Calculation',
        to: ROUTE_PATHS.COURSE_EVALUATIONS,
        icon: ListChecks,
        permission: PERMISSIONS.COURSE_EVALUATIONS_READ,
      },
    ],
  },
  {
    title: 'System',
    items: [
      {
        label: 'System Settings',
        to: ROUTE_PATHS.SYSTEM_SETTINGS,
        icon: Settings,
        permission: PERMISSIONS.SYSTEM_SETTINGS_READ,
      },
      {
        label: 'Audit Logs',
        to: ROUTE_PATHS.AUDIT_LOGS,
        icon: ScrollText,
        permission: PERMISSIONS.AUDIT_LOGS_READ,
      },
    ],
  },
];

function getBreadcrumbLabel(pathname: string): string {
  if (pathname === '/') return 'Overview / Dashboard';
  if (pathname.startsWith('/users')) return 'User & Access / Users';
  if (pathname.startsWith('/roles')) return 'User & Access / Roles & Permissions';
  if (pathname.startsWith('/academic-years')) return 'Academic Setup / Academic Years';
  if (pathname.startsWith('/system-settings')) return 'System / System Settings';
  if (pathname.startsWith('/audit-logs')) return 'System / Audit Logs';
  if (pathname.startsWith('/profile')) return 'Account / My Profile';
  return 'Administration';
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false);

  const { data: summary } = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: dashboardApi.getSummary,
    enabled: hasPermission(user, PERMISSIONS.DASHBOARD_READ),
    staleTime: 60 * 1000,
  });

  const handleLogout = async () => {
    await logout();
    navigate(ROUTE_PATHS.LOGIN, { replace: true });
  };

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !item.permission || hasPermission(user, item.permission),
    ),
  })).filter((group) => group.items.length > 0);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-primary text-primary-foreground">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link to={ROUTE_PATHS.DASHBOARD} className="flex items-center gap-2.5 overflow-hidden">
          <img
            src="/assets/ku-crest.svg"
            alt="KU Crest"
            className="h-8 w-8 shrink-0 rounded-md bg-white/10 p-0.5"
          />
          {!collapsed && (
            <div className="truncate">
              <p className="truncate text-xs font-medium text-slate-300">
                Kannur University
              </p>
              <p className="truncate text-sm font-semibold text-white">
                FYUGP Admissions
              </p>
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:inline-flex"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {visibleGroups.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-accent text-white'
                            : 'text-slate-200 hover:bg-white/10 hover:text-white',
                          collapsed && 'justify-center px-2',
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        {!collapsed && (
          <div className="rounded-md bg-white/5 px-3 py-2 text-xs text-slate-300">
            <p className="font-medium text-white">Level 1 — Foundation</p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Admin &amp; Access Governance
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 transition-all duration-200 lg:block',
          collapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-900/50 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <aside className="h-full w-64">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md p-2 text-foreground-muted hover:bg-slate-100 hover:text-foreground lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-sm font-medium text-foreground-muted">
              {getBreadcrumbLabel(location.pathname)}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {summary?.currentAcademicYear ? (
              <Badge variant="accent" className="hidden sm:inline-flex">
                AY: {summary.currentAcademicYear.name}
              </Badge>
            ) : (
              <Badge variant="warning" className="hidden sm:inline-flex">
                No Active Academic Year
              </Badge>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-1.5 text-left text-sm hover:bg-slate-50"
              >
                <UserCircle2 className="h-5 w-5 text-primary" />
                <div className="hidden max-w-[160px] sm:block">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {user?.fullName}
                  </p>
                  <p className="truncate text-[11px] text-foreground-muted">
                    {user?.roles[0]?.name || 'User'}
                  </p>
                </div>
              </button>

              {profileMenuOpen && (
                <div
                  className="absolute right-0 mt-1.5 w-52 rounded-md border border-border bg-surface py-1 shadow-panel"
                  onMouseLeave={() => setProfileMenuOpen(false)}
                >
                  <div className="border-b border-border px-3 py-2">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {user?.fullName}
                    </p>
                    <p className="truncate text-xs text-foreground-muted">
                      {user?.email || user?.mobile}
                    </p>
                  </div>
                  <Link
                    to={ROUTE_PATHS.PROFILE}
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-slate-50"
                  >
                    <UserCircle2 className="h-4 w-4 text-foreground-muted" />
                    My Profile &amp; Security
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-status-danger hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
