import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  GraduationCap,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Trophy,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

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
] as const;

export function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(ROUTE_PATHS.LOGIN, { replace: true });
  };

  const initials = (user?.fullName || 'S')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-background to-background">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-gradient-to-r from-[#0F2438] via-[#17324D] to-[#124559] text-primary-foreground shadow-md print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur-xs">
              <GraduationCap className="h-5 w-5 text-teal-300" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium uppercase tracking-wider text-teal-200/90">
                Kannur University FYUGP
              </p>
              <p className="truncate text-sm font-semibold text-white sm:text-base">
                Student Admission Portal
              </p>
            </div>
          </div>

          {/* Desktop Navigation Pills */}
          <nav className="hidden items-center gap-1 rounded-xl bg-white/10 p-1 backdrop-blur-xs md:flex">
            {STUDENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
                      isActive
                        ? 'bg-white text-primary shadow-sm'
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
          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-full bg-white/10 py-1 pl-1.5 pr-3 ring-1 ring-white/15 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-500 text-xs font-bold text-white">
                {initials}
              </span>
              <span className="max-w-[140px] truncate text-xs font-medium text-white">
                {user?.fullName}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>

        {/* Tablet Secondary Nav Bar (sm to md) */}
        <nav className="hidden border-t border-white/10 bg-[#0F2438]/60 sm:block md:hidden">
          <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-1.5 sm:px-6">
            {STUDENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
                      isActive
                        ? 'bg-white text-primary shadow-xs'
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
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pb-12 sm:pt-8">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 shadow-[0_-4px_16px_rgba(15,36,56,0.08)] backdrop-blur-md sm:hidden print:hidden"
      >
        <div className="grid grid-cols-4 gap-1">
          {STUDENT_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-medium transition-all',
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-foreground-muted hover:text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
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
