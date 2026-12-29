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
  SlidersHorizontal,
  Tags,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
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
  sectionScope: 'stream' | 'common';
  items: NavItem[];
}

function getStreamDisplayLabel(code: string): string {
  switch (code.toUpperCase()) {
    case 'UG':
      return 'UG';
    case 'PG':
      return 'PG';
    case 'BED':
      return 'B.Ed';
    case 'PG_DEPT':
      return 'PG Dept';
    default:
      return code.toUpperCase();
  }
}

/**
 * Dynamically builds the entire Admin Portal navigation based on the selected
 * Admission Stream (UG, PG, B.Ed, PG_DEPT, etc.).
 * - Stream-scoped sections change labels and available modules per academic level.
 * - Common platform sections (Colleges, University, Users, Roles, Academic Years, System)
 *   remain shared across all streams.
 */
function buildNavGroupsForStream(streamCode: string): NavGroup[] {
  const code = (streamCode || 'UG').toUpperCase();
  const label = getStreamDisplayLabel(code);

  const qualificationGroup: NavGroup =
    code === 'UG'
      ? {
          title: 'UG Qualification (+2 / HSE)',
          sectionScope: 'stream',
          items: [
            {
              label: 'Education Boards (+2)',
              to: ROUTE_PATHS.EDUCATION_BOARDS,
              icon: GraduationCap,
              permission: PERMISSIONS.EDUCATION_BOARDS_READ,
            },
            {
              label: '+2 Academic Streams',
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
        }
      : code === 'PG' || code === 'PG_DEPT'
        ? {
            title: `${label} Qualification (UG Degree)`,
            sectionScope: 'stream',
            items: [
              {
                label: 'Qualifying Degree Streams',
                to: ROUTE_PATHS.ACADEMIC_STREAMS,
                icon: Layers,
                permission: PERMISSIONS.ACADEMIC_STREAMS_READ,
              },
              {
                label: 'Degree / Core Subjects',
                to: ROUTE_PATHS.ACADEMIC_SUBJECTS,
                icon: BookMarked,
                permission: PERMISSIONS.ACADEMIC_SUBJECTS_READ,
              },
            ],
          }
        : {
            title: `${label} Qualification Setup`,
            sectionScope: 'stream',
            items: [
              {
                label: 'Qualifying Streams',
                to: ROUTE_PATHS.ACADEMIC_STREAMS,
                icon: Layers,
                permission: PERMISSIONS.ACADEMIC_STREAMS_READ,
              },
              {
                label: 'Optional / Core Subjects',
                to: ROUTE_PATHS.ACADEMIC_SUBJECTS,
                icon: BookMarked,
                permission: PERMISSIONS.ACADEMIC_SUBJECTS_READ,
              },
            ],
          };

  return [
    {
      title: `${label} Workspace`,
      sectionScope: 'stream',
      items: [
        {
          label: `${label} Dashboard`,
          to: ROUTE_PATHS.DASHBOARD,
          icon: LayoutDashboard,
          permission: PERMISSIONS.DASHBOARD_READ,
        },
        {
          label: `${label} Applications`,
          to: ROUTE_PATHS.ADMIN_APPLICATIONS,
          icon: ScrollText,
          permission: PERMISSIONS.APPLICATIONS_READ,
        },
      ],
    },
    {
      title: `${label} Programmes`,
      sectionScope: 'stream',
      items: [
        {
          label: `${label} Courses / Programmes`,
          to: ROUTE_PATHS.COURSES,
          icon: BookOpen,
          permission: PERMISSIONS.COURSES_READ,
        },
        {
          label: `${label} College Offerings`,
          to: ROUTE_PATHS.COLLEGE_COURSE_OFFERINGS,
          icon: Link2,
          permission: PERMISSIONS.COLLEGE_COURSE_OFFERINGS_READ,
        },
      ],
    },
    qualificationGroup,
    {
      title: `${label} Eligibility & Index`,
      sectionScope: 'stream',
      items: [
        {
          label: `${label} Eligibility Rules`,
          to: ROUTE_PATHS.COURSE_ELIGIBILITY_RULES,
          icon: ShieldCheck,
          permission: PERMISSIONS.ELIGIBILITY_RULES_READ,
        },
        {
          label: `${label} Course Index Rules`,
          to: ROUTE_PATHS.INDEX_CALCULATION_RULES,
          icon: Calculator,
          permission: PERMISSIONS.ELIGIBILITY_RULES_READ,
        },
        {
          label: `${label} Index Calculation`,
          to: ROUTE_PATHS.COURSE_EVALUATIONS,
          icon: ListChecks,
          permission: PERMISSIONS.COURSE_EVALUATIONS_READ,
        },
        {
          label: `${label} Ranking Policies`,
          to: ROUTE_PATHS.STREAM_RANKING_POLICIES,
          icon: SlidersHorizontal,
          permission: PERMISSIONS.RANKING_POLICIES_READ,
        },
      ],
    },
    {
      title: `${label} Seat Matrix`,
      sectionScope: 'stream',
      items: [
        {
          label: `${label} Seat Matrix Generation`,
          to: ROUTE_PATHS.SEAT_MATRIX_WORKSPACE,
          icon: Layers,
          permission: PERMISSIONS.SEAT_MATRIX_VIEW,
        },
      ],
    },
    {
      title: 'Common — Institution',
      sectionScope: 'common',
      items: [
        {
          label: 'University Profile',
          to: ROUTE_PATHS.UNIVERSITY_PROFILE,
          icon: Building,
          permission: PERMISSIONS.UNIVERSITY_PROFILE_READ,
        },
        {
          label: 'Colleges (Shared)',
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
        {
          label: 'Programme Categories',
          to: ROUTE_PATHS.PROGRAMME_CATEGORIES,
          icon: Layers,
          permission: PERMISSIONS.COURSES_READ,
        },
      ],
    },
    {
      title: 'Common — Platform & Access',
      sectionScope: 'common',
      items: [
        {
          label: 'Academic Years',
          to: ROUTE_PATHS.ACADEMIC_YEARS,
          icon: CalendarRange,
          permission: PERMISSIONS.ACADEMIC_YEARS_READ,
        },
        {
          label: 'Multi-Admission Setup',
          to: ROUTE_PATHS.MULTI_ADMISSION_SETUP,
          icon: Layers,
          permission: PERMISSIONS.ADMISSION_TYPES_READ,
        },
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
}

function getBreadcrumbLabel(pathname: string, streamLabel: string): string {
  if (pathname === '/') return `${streamLabel} Workspace / Dashboard`;
  if (pathname.startsWith('/applications')) return `${streamLabel} Workspace / Applications`;
  if (pathname.startsWith('/courses')) return `${streamLabel} Programmes / Courses`;
  if (pathname.startsWith('/college-course-offerings'))
    return `${streamLabel} Programmes / College Offerings`;
  if (pathname.startsWith('/course-eligibility-rules'))
    return `${streamLabel} Eligibility & Index / Eligibility Rules`;
  if (pathname.startsWith('/index-calculation-rules'))
    return `${streamLabel} Eligibility & Index / Course Index Rules`;
  if (pathname.startsWith('/course-evaluations'))
    return `${streamLabel} Eligibility & Index / Index Calculation`;
  if (pathname.startsWith('/ranking-policies'))
    return `${streamLabel} Eligibility & Index / Ranking Policies`;
  if (pathname.startsWith('/seat-matrix'))
    return `${streamLabel} Seat Matrix / Seat Matrix Generation`;
  if (pathname.startsWith('/education-boards')) return `${streamLabel} Qualification / Education Boards`;
  if (pathname.startsWith('/academic-streams')) return `${streamLabel} Qualification / Streams`;
  if (pathname.startsWith('/academic-subjects')) return `${streamLabel} Qualification / Subjects`;
  if (pathname.startsWith('/board-stream-subjects'))
    return `${streamLabel} Qualification / Board-Stream Subjects`;
  if (pathname.startsWith('/colleges')) return 'Common — Institution / Colleges';
  if (pathname.startsWith('/university-profile')) return 'Common — Institution / University Profile';
  if (pathname.startsWith('/users')) return 'Common — Platform / Users';
  if (pathname.startsWith('/roles')) return 'Common — Platform / Roles & Permissions';
  if (pathname.startsWith('/academic-years')) return 'Common — Platform / Academic Years';
  if (pathname.startsWith('/multi-admission-setup'))
    return 'Common — Platform / Multi-Admission Setup';
  if (pathname.startsWith('/system-settings')) return 'Common — Platform / System Settings';
  if (pathname.startsWith('/audit-logs')) return 'Common — Platform / Audit Logs';
  if (pathname.startsWith('/profile')) return 'Account / My Profile';
  return `${streamLabel} Administration`;
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const {
    activeAdmissionType,
    activeAdmissionCycle,
    availableAdmissionTypes,
    availableCycles,
    switchAdmissionType,
    switchAdmissionCycle,
  } = useAdmissionContext();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false);

  const activeStreamCode = activeAdmissionType?.code ?? 'UG';
  const activeStreamLabel = getStreamDisplayLabel(activeStreamCode);

  const { data: summary } = useQuery({
    queryKey: ['dashboard', 'summary', activeAdmissionType?.publicId],
    queryFn: dashboardApi.getSummary,
    enabled: hasPermission(user, PERMISSIONS.DASHBOARD_READ),
    staleTime: 60 * 1000,
  });

  const handleLogout = async () => {
    await logout();
    navigate(ROUTE_PATHS.LOGIN, { replace: true });
  };

  const navGroups = React.useMemo(
    () => buildNavGroupsForStream(activeStreamCode),
    [activeStreamCode],
  );

  const visibleGroups = React.useMemo(
    () =>
      navGroups
        .map((group) => ({
          ...group,
          items: group.items.filter(
            (item) => !item.permission || hasPermission(user, item.permission),
          ),
        }))
        .filter((group) => group.items.length > 0),
    [navGroups, user],
  );

  const handleStreamSelectChange = (newTypePublicId: string) => {
    const nextStream = availableAdmissionTypes.find((t) => t.publicId === newTypePublicId);
    switchAdmissionType(newTypePublicId);

    // If current route is UG-only (e.g. Education Boards, Board-Stream Subjects) and user switched away from UG,
    // redirect cleanly to Dashboard for the newly selected stream.
    const nextCode = nextStream?.code?.toUpperCase() ?? 'UG';
    const ugOnlyPaths: string[] = [
      ROUTE_PATHS.EDUCATION_BOARDS,
      ROUTE_PATHS.BOARD_STREAM_SUBJECTS,
      ROUTE_PATHS.STUDENT_CONFIG_PREVIEW,
    ];
    if (nextCode !== 'UG' && ugOnlyPaths.some((p) => location.pathname.startsWith(p))) {
      navigate(ROUTE_PATHS.DASHBOARD, { replace: true });
    }
  };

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
                {activeStreamLabel} Admissions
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

      {/* Sidebar Academic Level / Stream Selector */}
      {!collapsed && availableAdmissionTypes.length > 0 && (
        <div className="border-b border-white/10 px-3 py-3">
          <label
            htmlFor="sidebar-admission-level-select"
            className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-300"
          >
            Academic Level / Stream
          </label>
          <select
            id="sidebar-admission-level-select"
            value={activeAdmissionType?.publicId ?? ''}
            onChange={(e) => handleStreamSelectChange(e.target.value)}
            className="w-full rounded-md border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white focus:border-accent focus:outline-none"
          >
            {availableAdmissionTypes.map((stream) => (
              <option
                key={stream.publicId}
                value={stream.publicId}
                className="bg-slate-900 text-white"
              >
                {stream.code} — {stream.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {visibleGroups.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <p
                className={cn(
                  'mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider',
                  group.sectionScope === 'stream' ? 'text-amber-300/90' : 'text-slate-400',
                )}
              >
                {group.title}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={`${group.title}-${item.to}`}>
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
            <p className="font-medium text-white">
              Active Stream: {activeStreamLabel}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              {activeAdmissionCycle
                ? activeAdmissionCycle.name
                : activeAdmissionType?.name ?? 'Centralised Platform'}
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
              {getBreadcrumbLabel(location.pathname, activeStreamLabel)}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {availableAdmissionTypes.length > 0 && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="header-admission-level-select"
                  className="hidden text-xs font-semibold text-foreground-muted sm:inline"
                >
                  Level:
                </label>
                <select
                  id="header-admission-level-select"
                  aria-label="Select Admission Level"
                  value={activeAdmissionType?.publicId ?? ''}
                  onChange={(e) => handleStreamSelectChange(e.target.value)}
                  className="h-8 rounded-md border border-primary/30 bg-primary/5 px-2.5 text-xs font-semibold text-primary shadow-sm focus:border-primary focus:outline-none"
                >
                  {availableAdmissionTypes.map((stream) => (
                    <option key={stream.publicId} value={stream.publicId}>
                      {stream.code} — {stream.name}
                    </option>
                  ))}
                </select>
                {availableCycles.length > 1 && (
                  <select
                    aria-label="Admission Cycle"
                    value={activeAdmissionCycle?.publicId ?? ''}
                    onChange={(e) => switchAdmissionCycle(e.target.value)}
                    className="hidden h-8 max-w-[160px] rounded-md border border-border bg-surface px-2 text-xs text-foreground focus:border-accent focus:outline-none md:block"
                  >
                    {availableCycles.map((cycle) => (
                      <option key={cycle.publicId} value={cycle.publicId}>
                        {cycle.code}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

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
          <Outlet key={activeAdmissionType?.publicId ?? 'default'} />
        </main>
      </div>
    </div>
  );
}
