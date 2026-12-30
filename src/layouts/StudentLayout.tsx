import * as React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  GraduationCap,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

const prefetchRouteChunk = (path: string) => {
  switch (path) {
    case ROUTE_PATHS.STUDENT_HOME:
      void import('@/features/applications/pages/StudentDashboardPage');
      break;
    case ROUTE_PATHS.STUDENT_OPTIONS_INDEX:
      void import('@/features/applications/pages/StudentOptionsIndexPage');
      break;
    case ROUTE_PATHS.STUDENT_RANK_LISTS:
      void import('@/features/rank-lists/pages/StudentRankListsPage');
      break;
    case ROUTE_PATHS.STUDENT_ALLOTMENT:
      void import('@/features/allotment/pages/StudentAllotmentPage');
      break;
    case ROUTE_PATHS.STUDENT_CORRECTIONS:
      void import('@/features/applications/pages/StudentCorrectionsPage');
      break;
  }
};

const STUDENT_NAV_ITEMS = [
  {
    to: ROUTE_PATHS.STUDENT_HOME,
    label: 'Dashboard',
    shortLabel: 'Home',
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: ROUTE_PATHS.STUDENT_OPTIONS_INDEX,
    label: 'Options & Index',
    shortLabel: 'Options',
    icon: ListOrdered,
    end: false,
  },
  {
    to: ROUTE_PATHS.STUDENT_RANK_LISTS,
    label: 'Rank List',
    shortLabel: 'Ranks',
    icon: Trophy,
    end: false,
  },
  {
    to: ROUTE_PATHS.STUDENT_ALLOTMENT,
    label: 'Allotment',
    shortLabel: 'Allotment',
    icon: Award,
    end: false,
  },
  {
    to: ROUTE_PATHS.STUDENT_CORRECTIONS,
    label: 'Requests & Refunds',
    shortLabel: 'Requests',
    icon: SlidersHorizontal,
    end: false,
  },
] as const;

export function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(ROUTE_PATHS.LOGIN, { replace: true });
  };

  const initials = React.useMemo(
    () =>
      (user?.fullName || 'S')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join(''),
    [user?.fullName],
  );

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-foreground antialiased">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-gradient-to-r from-[#0C1E30] via-[#15314B] to-[#0F4C5C] text-white shadow-sm print:hidden">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/12 ring-1 ring-white/20 sm:h-10 sm:w-10">
              <GraduationCap className="h-5 w-5 text-teal-300" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-teal-200/90 sm:text-[11px]">
                Kannur University FYUGP
              </p>
              <p className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
                Student Portal
              </p>
            </div>
          </div>

          {/* Desktop Navigation Pills */}
          <nav
            aria-label="Primary Student Navigation"
            className="hidden items-center gap-1 rounded-xl bg-white/10 p-1 ring-1 ring-white/10 lg:flex"
          >
            {STUDENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onMouseEnter={() => prefetchRouteChunk(item.to)}
                  onFocus={() => prefetchRouteChunk(item.to)}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                      isActive
                        ? 'bg-white text-[#15314B] shadow-xs'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white',
                    )
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* User Profile & Sign Out */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 ring-1 ring-white/15 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 text-xs font-bold text-[#0C1E30]">
                {initials}
              </span>
              <span className="max-w-[130px] truncate text-xs font-medium text-white">
                {user?.fullName}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="h-8 border-white/20 bg-white/10 px-2.5 text-xs text-white hover:bg-white/20 sm:h-9 sm:px-3"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>

        {/* Tablet Secondary Nav Bar (sm to lg) */}
        <nav className="hidden border-t border-white/10 bg-[#0C1E30]/55 sm:block lg:hidden">
          <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-1.5 sm:px-6">
            {STUDENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onMouseEnter={() => prefetchRouteChunk(item.to)}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                      isActive
                        ? 'bg-white text-[#15314B] shadow-xs'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white',
                    )
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </NavLink>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-3.5 pb-24 pt-5 sm:px-6 sm:pb-12 sm:pt-7">
        <Outlet />
      </main>

      {/* Native-Style Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-1.5 pb-[env(safe-area-inset-bottom)] pt-1 shadow-[0_-6px_20px_rgba(12,30,48,0.08)] backdrop-blur-md sm:hidden print:hidden"
      >
        <div className="grid grid-cols-5 gap-0.5">
          {STUDENT_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onTouchStart={() => prefetchRouteChunk(item.to)}
                className={({ isActive }) =>
                  cn(
                    'relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[10px] font-semibold transition-colors',
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-slate-500 active:bg-slate-100',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute top-0.5 h-0.5 w-6 rounded-full bg-primary" />
                    )}
                    <Icon
                      className={cn(
                        'h-4 w-4 transition-transform',
                        isActive && 'scale-110 text-primary',
                      )}
                    />
                    <span className="truncate">{item.shortLabel}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
