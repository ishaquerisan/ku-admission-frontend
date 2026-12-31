import * as React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  Building2,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  FileWarning,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PieChart,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { Button } from '@/components/ui/Button';

interface NavEntry {
  label: string;
  to: string;
  active: boolean;
  icon: React.ComponentType<{ className?: string }>;
  visible: boolean;
}

interface NavGroup {
  title: string;
  items: NavEntry[];
}

export function CollegeLayout() {
  const { user, logout } = useAuth();
  const {
    availableAdmissionTypes,
    activeAdmissionType,
    availableCycles,
    activeAdmissionCycle,
    switchAdmissionType,
    switchAdmissionCycle,
  } = useAdmissionContext();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const canManageStaff = hasPermission(user, PERMISSIONS.COLLEGE_STAFF_MANAGE);
  const canViewStudents = hasPermission(user, PERMISSIONS.COLLEGE_STUDENTS_VIEW);
  const canViewRankLists = hasPermission(user, PERMISSIONS.COLLEGE_RANK_LISTS_VIEW);
  const canViewVacancies = hasPermission(user, PERMISSIONS.COLLEGE_VACANCY_VIEW);
  const canManageSpot = hasPermission(user, PERMISSIONS.COLLEGE_SPOT_ADMISSION_MANAGE);
  const canViewTransfers =
    hasPermission(user, PERMISSIONS.COLLEGE_TRANSFERS_VIEW) ||
    hasPermission(user, PERMISSIONS.COLLEGE_TC_VIEW);
  const canMessage = hasPermission(user, PERMISSIONS.COLLEGE_MESSAGES_MANAGE);
  const canExportReports = hasPermission(user, PERMISSIONS.COLLEGE_REPORTS_EXPORT);
  const isCollegeAdmin = Boolean(
    user?.roles.some((r) => r.code === 'COLLEGE_ADMIN'),
  );

  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const handleLogout = async () => {
    await logout();
    navigate(ROUTE_PATHS.LOGIN, { replace: true, state: null });
  };

  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab') || 'students';
  const currentFilter = searchParams.get('filter') || 'all';
  const isOps = location.pathname === `${ROUTE_PATHS.COLLEGE_HOME}/operations`;

  const navGroups: NavGroup[] = [
    {
      title: 'Overview',
      items: [
        {
          label: 'Dashboard',
          to: ROUTE_PATHS.COLLEGE_HOME,
          active: location.pathname === ROUTE_PATHS.COLLEGE_HOME,
          icon: LayoutDashboard,
          visible: true,
        },
      ],
    },
    {
      title: 'Admissions & Verification',
      items: [
        {
          label: 'Allotted Students',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=students&filter=all`,
          active: isOps && currentTab === 'students' && currentFilter !== 'admitted',
          icon: Users,
          visible: canViewStudents,
        },
        {
          label: 'Admitted Students',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=students&filter=admitted`,
          active: isOps && currentTab === 'students' && currentFilter === 'admitted',
          icon: UserCheck,
          visible: canViewStudents,
        },
        {
          label: 'Verification & Joining',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/admission-confirmation`,
          active:
            location.pathname === `${ROUTE_PATHS.COLLEGE_HOME}/admission-confirmation` &&
            currentTab !== 'defects',
          icon: ClipboardCheck,
          visible: true,
        },
        {
          label: 'Defect Memos',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/admission-confirmation?tab=defects`,
          active:
            location.pathname === `${ROUTE_PATHS.COLLEGE_HOME}/admission-confirmation` &&
            currentTab === 'defects',
          icon: FileWarning,
          visible: true,
        },
      ],
    },
    {
      title: 'Seats, Ranks & Spot',
      items: [
        {
          label: 'Published Rank Lists',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=rank-lists`,
          active: isOps && currentTab === 'rank-lists',
          icon: Award,
          visible: canViewRankLists,
        },
        {
          label: 'Seat Matrix & Vacancies',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=vacancies`,
          active: isOps && currentTab === 'vacancies',
          icon: BarChart3,
          visible: canViewVacancies,
        },
        {
          label: 'Quota Admissions',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=quotas`,
          active: isOps && currentTab === 'quotas',
          icon: PieChart,
          visible: canViewVacancies,
        },
        {
          label: 'Spot Admissions',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=spot`,
          active: isOps && currentTab === 'spot',
          icon: Sparkles,
          visible: canManageSpot,
        },
        {
          label: 'Final Admitted Verification',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/post-allotment`,
          active: location.pathname === `${ROUTE_PATHS.COLLEGE_HOME}/post-allotment`,
          icon: ClipboardCheck,
          visible: true,
        },
      ],
    },
    {
      title: 'Records & Communication',
      items: [
        {
          label: 'Transfers & TC',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=transfers`,
          active: isOps && currentTab === 'transfers',
          icon: ArrowLeftRight,
          visible: canViewTransfers,
        },
        {
          label: 'Section Messages',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=messages`,
          active: isOps && currentTab === 'messages',
          icon: Mail,
          visible: canMessage,
        },
        {
          label: 'Reports & Registers',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=reports`,
          active: isOps && currentTab === 'reports',
          icon: FileSpreadsheet,
          visible: canExportReports,
        },
      ],
    },
    {
      title: 'Administration',
      items: [
        {
          label: 'College Staff',
          to: `${ROUTE_PATHS.COLLEGE_HOME}/staff`,
          active: location.pathname === `${ROUTE_PATHS.COLLEGE_HOME}/staff`,
          icon: ShieldCheck,
          visible: canManageStaff,
        },
      ],
    },
  ]
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.visible),
    }))
    .filter((group) => group.items.length > 0);

  const activeNavLabel =
    navGroups.flatMap((g) => g.items).find((i) => i.active)?.label || 'College Portal';

  const initials = (user?.fullName || 'CA')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const SidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-slate-950 via-[#0d2240] to-[#0a1a33] text-slate-100">
      {/* Brand Header */}
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 text-slate-950 shadow-lg shadow-teal-500/20">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium uppercase tracking-wider text-teal-300/90">
            Kannur University
          </p>
          <p className="truncate text-sm font-bold tracking-tight text-white">
            College Portal
          </p>
        </div>
      </div>

      {/* Role Pill */}
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
          <Building2 className="h-4 w-4 shrink-0 text-teal-300" />
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-white">
              {isCollegeAdmin ? 'College Administrator' : 'College Staff Officer'}
            </p>
            <p className="truncate text-[10px] text-slate-400">
              {isCollegeAdmin ? 'Full College Scope + Staff' : 'Admission & Verification Scope'}
            </p>
          </div>
        </div>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {navGroups.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400/90">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label}>
                    <Link
                      to={item.to}
                      className={
                        item.active
                          ? 'group flex items-center justify-between rounded-lg bg-gradient-to-r from-teal-500/25 to-cyan-500/10 px-3 py-2 text-xs font-semibold text-white ring-1 ring-teal-400/30 transition-all'
                          : 'group flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-all hover:bg-white/5 hover:text-white'
                      }
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon
                          className={
                            item.active
                              ? 'h-4 w-4 shrink-0 text-teal-300'
                              : 'h-4 w-4 shrink-0 text-slate-400 group-hover:text-teal-300'
                          }
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.active && (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-teal-300" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User Footer */}
      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-500/20 text-xs font-bold text-teal-200 ring-1 ring-teal-400/30">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              {user?.fullName || 'College User'}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {user?.email || ''}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          className="w-full justify-center border-white/15 bg-white/5 text-slate-100 hover:bg-red-500/20 hover:border-red-400/40 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50/80">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 lg:block lg:sticky lg:top-0 lg:h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col shadow-2xl">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400">
                  {isCollegeAdmin ? 'College Admin' : 'College Staff'} / Portal
                </p>
                <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                  {activeNavLabel}
                </h1>
              </div>
            </div>

            {/* Stream & Cycle Switchers */}
            <div className="flex flex-wrap items-center gap-2">
              {availableAdmissionTypes.length > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
                  <span className="hidden text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:inline">
                    Stream
                  </span>
                  <select
                    aria-label="Admission Stream"
                    value={activeAdmissionType?.publicId || ''}
                    onChange={(e) => switchAdmissionType(e.target.value)}
                    className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                  >
                    {availableAdmissionTypes.map((type) => (
                      <option key={type.publicId} value={type.publicId}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {availableCycles.length > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50/70 px-2.5 py-1">
                  <span className="hidden text-[10px] font-semibold uppercase tracking-wider text-teal-700 sm:inline">
                    Cycle
                  </span>
                  <select
                    aria-label="Admission Cycle"
                    value={activeAdmissionCycle?.publicId || ''}
                    onChange={(e) => switchAdmissionCycle(e.target.value)}
                    className="bg-transparent text-xs font-semibold text-teal-900 focus:outline-none"
                  >
                    {availableCycles.map((cycle) => (
                      <option key={cycle.publicId} value={cycle.publicId}>
                        {cycle.code}
                      </option>
                    ))}
                  </select>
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
