import * as React from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BookMarked,
  BookOpen,
  Building,
  Building2,
  Calculator,
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  FilePenLine,
  FileWarning,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Link2,
  ListChecks,
  LogOut,
  Menu,
  MessageSquare,
  ReceiptIndianRupee,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Tags,
  UserCheck,
  UserCircle2,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { PERMISSIONS } from '@/constants/permissions';
import {
  getPortalHomePath,
  hasPermission,
  isSectionStaffOnly,
} from '@/lib/permissions';
import { dashboardApi } from '@/features/dashboard/api/dashboard.api';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
}

interface NavGroup {
  id: string;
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

function buildSectionStaffNavGroups(streamCode: string): NavGroup[] {
  const code = (streamCode || 'UG').toUpperCase();
  const label = getStreamDisplayLabel(code);

  return [
    {
      id: 'section-operations',
      title: `${label} Section Operations`,
      sectionScope: 'stream',
      items: [
        {
          label: 'Live Statistics & Work Queue',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=overview`,
          icon: Activity,
          permission: PERMISSIONS.SECTION_STATISTICS_VIEW,
        },
        {
          label: 'Student Verification & Profile Edit',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=students`,
          icon: UserCheck,
          permission: PERMISSIONS.SECTION_STUDENTS_VIEW,
        },
        {
          label: `${label} Applications`,
          to: ROUTE_PATHS.ADMIN_APPLICATIONS,
          icon: ScrollText,
          permission: PERMISSIONS.APPLICATIONS_READ,
        },
        {
          label: 'Correction Requests',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=corrections`,
          icon: FilePenLine,
          permission: PERMISSIONS.SECTION_CORRECTIONS_PROCESS,
        },
      ],
    },
    {
      id: 'section-memos-refunds',
      title: `${label} Memos, Refunds & Trial`,
      sectionScope: 'stream',
      items: [
        {
          label: 'Refunds (L9)',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=refunds`,
          icon: ReceiptIndianRupee,
          permission: PERMISSIONS.SECTION_REFUNDS_VIEW,
        },
        {
          label: `${label} Defect Memos & Re-Admit`,
          to: `${ROUTE_PATHS.ADMISSION_CONFIRMATION}?tab=defects`,
          icon: FileWarning,
          permission: PERMISSIONS.DEFECT_MEMO_VIEW,
        },
        {
          label: 'Reconsider Requests',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=memos`,
          icon: ClipboardCheck,
          permission: PERMISSIONS.SECTION_MEMOS_ISSUE,
        },
        {
          label: 'Trial Registration (Sandbox)',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=trial`,
          icon: FlaskConical,
          permission: PERMISSIONS.SECTION_TRIAL_REGISTRATION_MANAGE,
        },
        {
          label: 'Section Messages',
          to: ROUTE_PATHS.SECTION_MESSAGES,
          icon: MessageSquare,
          permission: PERMISSIONS.COLLEGE_MESSAGES_MANAGE,
        },
      ],
    },
    {
      id: 'section-colleges-seats',
      title: 'Colleges, Seat Matrix & Spot',
      sectionScope: 'common',
      items: [
        {
          label: 'Colleges',
          to: ROUTE_PATHS.COLLEGES,
          icon: Building2,
          permission: PERMISSIONS.COLLEGES_READ,
        },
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
        {
          label: `${label} Seat Matrix`,
          to: ROUTE_PATHS.SEAT_MATRIX_WORKSPACE,
          icon: Layers,
          permission: PERMISSIONS.SEAT_MATRIX_VIEW,
        },
        {
          label: `${label} Spot & Vacancies`,
          to: ROUTE_PATHS.COLLEGE_OPERATIONS,
          icon: Building2,
          permission: PERMISSIONS.COLLEGE_VACANCY_VIEW,
        },
        {
          label: `${label} Post-Allotment & Exam Dataset`,
          to: ROUTE_PATHS.POST_ALLOTMENT,
          icon: ShieldCheck,
          permission: PERMISSIONS.POST_ALLOTMENT_VIEW,
        },
      ],
    },
  ];
}

function buildNavGroupsForStream(streamCode: string): NavGroup[] {
  const code = (streamCode || 'UG').toUpperCase();
  const label = getStreamDisplayLabel(code);

  const qualificationItems: NavItem[] =
    code === 'UG'
      ? [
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
        ]
      : code === 'PG' || code === 'PG_DEPT'
        ? [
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
          ]
        : [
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
          ];

  return [
    // 1. Most Used Daily — Dashboard, Live Stats & Student Applications
    {
      id: 'daily-workspace',
      title: `${label} Overview & Applications`,
      sectionScope: 'stream',
      items: [
        {
          label: `${label} Dashboard`,
          to: ROUTE_PATHS.DASHBOARD,
          icon: LayoutDashboard,
          permission: PERMISSIONS.DASHBOARD_READ,
        },
        {
          label: 'Live Statistics & Work Queue',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=overview`,
          icon: Activity,
          permission: PERMISSIONS.SECTION_STATISTICS_VIEW,
        },
        {
          label: `${label} Applications`,
          to: ROUTE_PATHS.ADMIN_APPLICATIONS,
          icon: ScrollText,
          permission: PERMISSIONS.APPLICATIONS_READ,
        },
        {
          label: 'Student Verification & Profile Edit',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=students`,
          icon: UserCheck,
          permission: PERMISSIONS.SECTION_STUDENTS_VIEW,
        },
        {
          label: 'Correction Requests',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=corrections`,
          icon: FilePenLine,
          permission: PERMISSIONS.SECTION_CORRECTIONS_PROCESS,
        },
      ],
    },
    // 2. Core Admission Pipeline — Step-by-Step Processing
    {
      id: 'admission-process',
      title: `${label} Allotment & Admission`,
      sectionScope: 'stream',
      items: [
        {
          label: `${label} Index Calculation`,
          to: ROUTE_PATHS.COURSE_EVALUATIONS,
          icon: Calculator,
          permission: PERMISSIONS.COURSE_EVALUATIONS_READ,
        },
        {
          label: `${label} Seat Matrix Generation`,
          to: ROUTE_PATHS.SEAT_MATRIX_WORKSPACE,
          icon: Layers,
          permission: PERMISSIONS.SEAT_MATRIX_VIEW,
        },
        {
          label: `${label} Rank Lists & Publication`,
          to: ROUTE_PATHS.RANK_LISTS,
          icon: ListChecks,
          permission: PERMISSIONS.RANK_LIST_VIEW,
        },
        {
          label: `${label} Allotment (IGCVR)`,
          to: ROUTE_PATHS.ALLOTMENT_WORKSPACE,
          icon: Layers,
          permission: PERMISSIONS.ALLOTMENT_RUN_VIEW,
        },
        {
          label: `${label} Confirmation & Joining`,
          to: ROUTE_PATHS.ADMISSION_CONFIRMATION,
          icon: ShieldCheck,
          permission: PERMISSIONS.ADMISSION_CONFIRMATION_VIEW,
        },
        {
          label: `${label} College Ops, Spot & Messages`,
          to: ROUTE_PATHS.COLLEGE_OPERATIONS,
          icon: Building2,
          permission: PERMISSIONS.COLLEGE_STUDENTS_VIEW,
        },
        {
          label: `${label} Post-Allotment & Exam Dataset`,
          to: ROUTE_PATHS.POST_ALLOTMENT,
          icon: ShieldCheck,
          permission: PERMISSIONS.POST_ALLOTMENT_VIEW,
        },
      ],
    },
    // 3. Memos, Refunds & Special Cases
    {
      id: 'memos-refunds-special',
      title: `${label} Memos, Refunds & Special`,
      sectionScope: 'stream',
      items: [
        {
          label: `${label} Defect Memos & Re-Admit`,
          to: `${ROUTE_PATHS.ADMISSION_CONFIRMATION}?tab=defects`,
          icon: FileWarning,
          permission: PERMISSIONS.ADMISSION_CONFIRMATION_VIEW,
        },
        {
          label: 'Reconsider Requests',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=memos`,
          icon: ClipboardCheck,
          permission: PERMISSIONS.SECTION_MEMOS_ISSUE,
        },
        {
          label: 'Refunds (L9)',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=refunds`,
          icon: ReceiptIndianRupee,
          permission: PERMISSIONS.SECTION_REFUNDS_VIEW,
        },
        {
          label: 'Special Routes (Sports / Community)',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=special-routes`,
          icon: Sparkles,
          permission: PERMISSIONS.SECTION_SPECIAL_ADMISSIONS_MANAGE,
        },
        {
          label: 'Trial Registration (Sandbox)',
          to: `${ROUTE_PATHS.SECTION_ADMINISTRATION}?tab=trial`,
          icon: FlaskConical,
          permission: PERMISSIONS.SECTION_TRIAL_REGISTRATION_MANAGE,
        },
        {
          label: 'Section Messages',
          to: ROUTE_PATHS.SECTION_MESSAGES,
          icon: MessageSquare,
          permission: PERMISSIONS.COLLEGE_MESSAGES_MANAGE,
        },
      ],
    },
    // 4. Colleges & Courses — All Institution & Programme Masters Together
    {
      id: 'colleges-courses',
      title: 'Colleges & Courses',
      sectionScope: 'common',
      items: [
        {
          label: 'Colleges',
          to: ROUTE_PATHS.COLLEGES,
          icon: Building2,
          permission: PERMISSIONS.COLLEGES_READ,
        },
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
        {
          label: 'University Profile',
          to: ROUTE_PATHS.UNIVERSITY_PROFILE,
          icon: Building,
          permission: PERMISSIONS.UNIVERSITY_PROFILE_READ,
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
    // 5. Rules & Qualification Setup
    {
      id: 'rules-qualification',
      title: `${label} Rules & Qualification`,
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
        ...qualificationItems,
      ],
    },
    // 6. Staff, Users & System Settings
    {
      id: 'staff-system',
      title: 'Staff, Users & System',
      sectionScope: 'common',
      items: [
        {
          label: 'Section Staff & Permissions',
          to: ROUTE_PATHS.SECTION_STAFF,
          icon: UserCog,
          permission: PERMISSIONS.USERS_READ,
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

function getBreadcrumbParts(
  pathname: string,
  search: string,
  streamLabel: string,
): [string, string] {
  if (pathname === '/') return [`${streamLabel} Workspace`, 'Dashboard'];
  if (pathname.startsWith('/applications')) return [`${streamLabel} Workspace`, 'Applications'];
  if (pathname.startsWith('/courses')) return [`${streamLabel} Programmes`, 'Courses'];
  if (pathname.startsWith('/college-course-offerings'))
    return [`${streamLabel} Programmes`, 'College Offerings'];
  if (pathname.startsWith('/course-eligibility-rules'))
    return [`${streamLabel} Eligibility & Index`, 'Eligibility Rules'];
  if (pathname.startsWith('/index-calculation-rules'))
    return [`${streamLabel} Eligibility & Index`, 'Course Index Rules'];
  if (pathname.startsWith('/course-evaluations'))
    return [`${streamLabel} Eligibility & Index`, 'Index Calculation'];
  if (pathname.startsWith('/seat-matrix'))
    return [`${streamLabel} Pipeline`, 'Seat Matrix Generation'];
  if (pathname.startsWith('/rank-lists'))
    return [`${streamLabel} Pipeline`, 'Rank Lists & Publication'];
  if (pathname.startsWith('/allotment'))
    return [`${streamLabel} Pipeline`, 'Allotment Engine (IGCVR)'];
  if (pathname.startsWith('/admission-confirmation')) {
    const tab = new URLSearchParams(search).get('tab');
    if (tab === 'defects') return [`${streamLabel} Memos`, 'Defect Memos & Re-Admit'];
    return [`${streamLabel} Pipeline`, 'Confirmation & Joining'];
  }
  if (pathname.startsWith('/section-administration')) {
    const tab = new URLSearchParams(search).get('tab');
    const tabLabels: Record<string, string> = {
      overview: 'Live Statistics & Work Queue',
      students: 'Student Verification & Profile Edit',
      corrections: 'Correction Requests',
      refunds: 'Refunds (L9)',
      trial: 'Trial Registration (Sandbox)',
      memos: 'Reconsider Requests',
      'special-routes': 'Special Admission Routes',
    };
    return [
      `${streamLabel} Section Module`,
      (tab && tabLabels[tab]) || 'Live Statistics & Work Queue',
    ];
  }
  if (pathname.startsWith('/section-messages'))
    return [`${streamLabel} Communication`, 'Section Messages'];
  if (pathname.startsWith('/college-operations'))
    return [`${streamLabel} Pipeline`, 'College Ops, Spot & Messages'];
  if (pathname.startsWith('/education-boards'))
    return [`${streamLabel} Qualification`, 'Education Boards'];
  if (pathname.startsWith('/academic-streams'))
    return [`${streamLabel} Qualification`, 'Streams'];
  if (pathname.startsWith('/academic-subjects'))
    return [`${streamLabel} Qualification`, 'Subjects'];
  if (pathname.startsWith('/board-stream-subjects'))
    return [`${streamLabel} Qualification`, 'Board-Stream Subjects'];
  if (pathname.startsWith('/colleges')) return ['Institution Masters', 'Colleges'];
  if (pathname.startsWith('/university-profile'))
    return ['Institution Masters', 'University Profile'];
  if (pathname.startsWith('/users')) return ['Platform & Access', 'Users'];
  if (pathname.startsWith('/section-staff'))
    return ['Platform & Access', 'Section Staff & Permissions'];
  if (pathname.startsWith('/roles')) return ['Platform & Access', 'Roles & Permissions'];
  if (pathname.startsWith('/academic-years')) return ['Platform & Access', 'Academic Years'];
  if (pathname.startsWith('/multi-admission-setup'))
    return ['Platform & Access', 'Multi-Admission Setup'];
  if (pathname.startsWith('/system-settings'))
    return ['Platform & Access', 'System Settings'];
  if (pathname.startsWith('/audit-logs')) return ['Platform & Access', 'Audit Logs'];
  if (pathname.startsWith('/profile')) return ['Account', 'My Profile'];
  return [`${streamLabel} Administration`, 'Overview'];
}

function getInitials(name?: string | null): string {
  if (!name) return 'AD';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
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
  const [menuSearch, setMenuSearch] = React.useState('');
  const [collapsedGroups, setCollapsedGroups] = React.useState<Record<string, boolean>>({});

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

  const sectionStaffMode = isSectionStaffOnly(user);
  const homePath = React.useMemo(() => getPortalHomePath(user), [user]);

  React.useEffect(() => {
    if (
      sectionStaffMode &&
      location.pathname === ROUTE_PATHS.DASHBOARD &&
      homePath !== ROUTE_PATHS.DASHBOARD
    ) {
      navigate(homePath, { replace: true });
    }
  }, [sectionStaffMode, location.pathname, homePath, navigate]);

  const navGroups = React.useMemo(
    () =>
      sectionStaffMode
        ? buildSectionStaffNavGroups(activeStreamCode)
        : buildNavGroupsForStream(activeStreamCode),
    [activeStreamCode, sectionStaffMode],
  );

  const visibleGroups = React.useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (item.permission && !hasPermission(user, item.permission)) return false;
          if (!q) return true;
          return (
            item.label.toLowerCase().includes(q) ||
            group.title.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [navGroups, user, menuSearch]);

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleStreamSelectChange = (newTypePublicId: string) => {
    const nextStream = availableAdmissionTypes.find((t) => t.publicId === newTypePublicId);
    switchAdmissionType(newTypePublicId);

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

  const [crumbSection, crumbPage] = getBreadcrumbParts(
    location.pathname,
    location.search,
    activeStreamLabel,
  );

  const isDefectsRoute =
    location.pathname === ROUTE_PATHS.ADMISSION_CONFIRMATION &&
    new URLSearchParams(location.search).get('tab') === 'defects';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#0B1F36] via-[#0F2942] to-[#091A2E] text-white shadow-xl">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link to={homePath} className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 p-1 ring-1 ring-white/15">
            <img
              src="/assets/ku-crest.svg"
              alt="KU Crest"
              className="h-full w-full object-contain"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium tracking-wide text-teal-300/90">
                Kannur University
              </p>
              <p className="truncate text-sm font-bold tracking-tight text-white">
                {activeStreamLabel} {sectionStaffMode ? 'Section Portal' : 'Admin Portal'}
              </p>
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white lg:inline-flex"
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
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Stream Selector & Quick Menu Search */}
      {!collapsed && (
        <div className="space-y-2.5 border-b border-white/10 px-3 py-3">
          {availableAdmissionTypes.length > 0 && (
            <div>
              <label
                htmlFor="sidebar-admission-level-select"
                className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400"
              >
                Admission Stream
              </label>
              <select
                id="sidebar-admission-level-select"
                value={activeAdmissionType?.publicId ?? ''}
                onChange={(e) => handleStreamSelectChange(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors focus:border-teal-400 focus:bg-white/15 focus:outline-none"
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

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder="Quick find menu..."
              className="h-8 w-full rounded-lg border border-white/10 bg-white/5 pl-8 pr-2.5 text-xs text-white placeholder:text-slate-400 focus:border-teal-400/60 focus:bg-white/10 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-3.5" aria-label="Main navigation">
        {visibleGroups.map((group) => {
          const isGroupCollapsed = !menuSearch.trim() && Boolean(collapsedGroups[group.id]);
          return (
            <div key={group.id}>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="mb-1 flex w-full items-center justify-between rounded-md px-2 py-1 text-left transition-colors hover:bg-white/5"
                >
                  <span
                    className={cn(
                      'text-[10px] font-bold uppercase tracking-wider',
                      group.sectionScope === 'stream'
                        ? 'text-teal-300/90'
                        : 'text-slate-400',
                    )}
                  >
                    {group.title}
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 text-slate-400 transition-transform',
                      isGroupCollapsed && '-rotate-90',
                    )}
                  />
                </button>
              )}

              {(!isGroupCollapsed || collapsed) && (
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const [itemPath, itemQuery] = item.to.split('?');
                    const hasQuery = Boolean(itemQuery);
                    return (
                      <li key={`${group.id}-${item.to}`}>
                        <NavLink
                          to={item.to}
                          end={item.to === '/'}
                          onClick={() => setMobileOpen(false)}
                          title={collapsed ? item.label : undefined}
                          className={({ isActive }) => {
                            const effectiveActive = hasQuery
                              ? location.pathname === itemPath &&
                                (location.search === `?${itemQuery}` ||
                                  (itemPath === ROUTE_PATHS.SECTION_ADMINISTRATION &&
                                    itemQuery === 'tab=overview' &&
                                    !location.search))
                              : itemPath === ROUTE_PATHS.ADMISSION_CONFIRMATION
                                ? isActive && !isDefectsRoute
                                : isActive;
                            return cn(
                              'group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all',
                              effectiveActive
                                ? 'bg-gradient-to-r from-teal-600 to-teal-500 text-white shadow-sm'
                                : 'text-slate-300 hover:bg-white/10 hover:text-white',
                              collapsed && 'justify-center px-2',
                            );
                          }}
                        >
                          <Icon className="h-4 w-4 shrink-0 opacity-90" aria-hidden="true" />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Active Cycle Footer */}
      {!collapsed && (
        <div className="border-t border-white/10 p-3">
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <p className="font-semibold text-white">
                {activeStreamLabel} Stream Active
              </p>
            </div>
            <p className="mt-1 truncate text-[11px] text-slate-300/80">
              {activeAdmissionCycle
                ? activeAdmissionCycle.name
                : activeAdmissionType?.name ?? 'Centralised Admission Platform'}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-100/70">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 transition-all duration-200 lg:block',
          collapsed ? 'w-[74px]' : 'w-[272px]',
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-900/60 backdrop-blur-[2px] lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <aside className="h-full w-[272px]">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Glassmorphic Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/85 bg-white/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm">
              <span className="hidden truncate font-medium text-slate-400 sm:inline">
                {crumbSection}
              </span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="truncate font-semibold text-slate-800">{crumbPage}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {availableAdmissionTypes.length > 0 && (
              <div className="flex items-center gap-2">
                <select
                  id="header-admission-level-select"
                  aria-label="Select Admission Level"
                  value={activeAdmissionType?.publicId ?? ''}
                  onChange={(e) => handleStreamSelectChange(e.target.value)}
                  className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-primary shadow-xs transition-colors hover:border-slate-300 focus:border-accent focus:bg-white focus:outline-none"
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
                    className="hidden h-8 max-w-[160px] rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 focus:border-accent focus:outline-none md:block"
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
              <span className="hidden items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-semibold text-teal-800 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                AY {summary.currentAcademicYear.name}
              </span>
            ) : (
              <span className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800 sm:inline-flex">
                No Active AY
              </span>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-2.5 py-1.5 text-left shadow-xs transition-all hover:border-slate-300 hover:bg-slate-50"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent text-[11px] font-bold text-white">
                  {getInitials(user?.fullName)}
                </div>
                <div className="hidden max-w-[150px] sm:block">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {user?.fullName}
                  </p>
                  <p className="truncate text-[10px] font-medium text-slate-500">
                    {user?.roles[0]?.name || 'Administrator'}
                  </p>
                </div>
              </button>

              {profileMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-panel"
                  onMouseLeave={() => setProfileMenuOpen(false)}
                >
                  <div className="border-b border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {user?.fullName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {user?.email || user?.mobile}
                    </p>
                  </div>
                  <Link
                    to={ROUTE_PATHS.PROFILE}
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <UserCircle2 className="h-4 w-4 text-slate-400" />
                    My Profile &amp; Security
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="admin-shell mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet key={activeAdmissionType?.publicId ?? 'default'} />
        </main>
      </div>
    </div>
  );
}
