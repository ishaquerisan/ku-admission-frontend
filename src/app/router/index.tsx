import * as React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ROUTE_PATHS } from './route-paths';
import { ProtectedRoute } from './ProtectedRoute';
import { PERMISSIONS } from '@/constants/permissions';
import { AuthLayout } from '@/layouts/AuthLayout';
import { StudentLayout } from '@/layouts/StudentLayout';

const AdminLayout = React.lazy(() =>
  import('@/layouts/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const CollegeLayout = React.lazy(() =>
  import('@/layouts/CollegeLayout').then((m) => ({ default: m.CollegeLayout })),
);

function lazyNamed<K extends string, P>(
  loader: () => Promise<Record<K, React.ComponentType<P>>>,
  exportName: K,
) {
  return React.lazy(() =>
    loader().then((m) => ({ default: m[exportName] })),
  );
}

function RouteFallback() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center p-6">
      <div className="flex flex-col items-center gap-2.5">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-xs font-medium text-foreground-muted">Loading...</p>
      </div>
    </div>
  );
}

function withSuspense(node: React.ReactNode) {
  return <React.Suspense fallback={<RouteFallback />}>{node}</React.Suspense>;
}

const LoginPage = lazyNamed(() => import('@/features/auth/pages/LoginPage'), 'LoginPage');
const StudentRegisterPage = lazyNamed(() => import('@/features/auth/pages/StudentRegisterPage'), 'StudentRegisterPage');
const VerifyContactPage = lazyNamed(() => import('@/features/auth/pages/VerifyContactPage'), 'VerifyContactPage');
const ForgotPasswordPage = lazyNamed(() => import('@/features/auth/pages/ForgotPasswordPage'), 'ForgotPasswordPage');
const ResetPasswordPage = lazyNamed(() => import('@/features/auth/pages/ResetPasswordPage'), 'ResetPasswordPage');
const ProfilePage = lazyNamed(() => import('@/features/auth/pages/ProfilePage'), 'ProfilePage');
const DashboardPage = lazyNamed(() => import('@/features/dashboard/pages/DashboardPage'), 'DashboardPage');
const StudentDashboardPage = lazyNamed(() => import('@/features/applications/pages/StudentDashboardPage'), 'StudentDashboardPage');
const StudentApplicationWizardPage = lazyNamed(() => import('@/features/applications/pages/StudentApplicationWizardPage'), 'StudentApplicationWizardPage');
const StudentOptionsIndexPage = lazyNamed(() => import('@/features/applications/pages/StudentOptionsIndexPage'), 'StudentOptionsIndexPage');
const StudentRankListsPage = lazyNamed(() => import('@/features/rank-lists/pages/StudentRankListsPage'), 'StudentRankListsPage');
const StudentAllotmentPage = lazyNamed(() => import('@/features/allotment/pages/StudentAllotmentPage'), 'StudentAllotmentPage');
const StudentCorrectionsPage = lazyNamed(() => import('@/features/applications/pages/StudentCorrectionsPage'), 'StudentCorrectionsPage');
const AdminApplicationsPage = lazyNamed(() => import('@/features/applications/pages/AdminApplicationsPage'), 'AdminApplicationsPage');
const UsersPage = lazyNamed(() => import('@/features/users/pages/UsersPage'), 'UsersPage');
const UserDetailsPage = lazyNamed(() => import('@/features/users/pages/UserDetailsPage'), 'UserDetailsPage');
const SectionStaffPage = lazyNamed(() => import('@/features/users/pages/SectionStaffPage'), 'SectionStaffPage');
const RolesPage = lazyNamed(() => import('@/features/roles-permissions/pages/RolesPage'), 'RolesPage');
const RoleDetailsPage = lazyNamed(() => import('@/features/roles-permissions/pages/RoleDetailsPage'), 'RoleDetailsPage');
const AcademicYearsPage = lazyNamed(() => import('@/features/academic-years/pages/AcademicYearsPage'), 'AcademicYearsPage');
const SystemSettingsPage = lazyNamed(() => import('@/features/system-settings/pages/SystemSettingsPage'), 'SystemSettingsPage');
const AuditLogsPage = lazyNamed(() => import('@/features/audit-logs/pages/AuditLogsPage'), 'AuditLogsPage');
// Level 2
const UniversityProfilePage = lazyNamed(() => import('@/features/universities/pages/UniversityProfilePage'), 'UniversityProfilePage');
const CollegesPage = lazyNamed(() => import('@/features/colleges/pages/CollegesPage'), 'CollegesPage');
const CollegeDetailsPage = lazyNamed(() => import('@/features/colleges/pages/CollegeDetailsPage'), 'CollegeDetailsPage');
const CollegeStaffManagementPage = lazyNamed(() => import('@/features/colleges/pages/CollegeStaffManagementPage'), 'CollegeStaffManagementPage');
const CollegeClassificationsPage = lazyNamed(() => import('@/features/colleges/pages/CollegeClassificationsPage'), 'CollegeClassificationsPage');
const ProgrammeCategoriesPage = lazyNamed(() => import('@/features/courses/pages/ProgrammeCategoriesPage'), 'ProgrammeCategoriesPage');
const CoursesPage = lazyNamed(() => import('@/features/courses/pages/CoursesPage'), 'CoursesPage');
const CollegeCourseOfferingsPage = lazyNamed(() => import('@/features/college-courses/pages/CollegeCourseOfferingsPage'), 'CollegeCourseOfferingsPage');
const AffiliationsPage = lazyNamed(() => import('@/features/affiliations/pages/AffiliationsPage'), 'AffiliationsPage');
const CourseIntakesPage = lazyNamed(() => import('@/features/course-intakes/pages/CourseIntakesPage'), 'CourseIntakesPage');
// Level 3
const EducationBoardsPage = lazyNamed(() => import('@/features/education-boards/pages/EducationBoardsPage'), 'EducationBoardsPage');
const ExaminationSchemesPage = lazyNamed(() => import('@/features/education-boards/pages/ExaminationSchemesPage'), 'ExaminationSchemesPage');
const AcademicStreamsPage = lazyNamed(() => import('@/features/academic-streams/pages/AcademicStreamsPage'), 'AcademicStreamsPage');
const AcademicSubjectsPage = lazyNamed(() => import('@/features/subjects/pages/AcademicSubjectsPage'), 'AcademicSubjectsPage');
const BoardStreamSubjectsPage = lazyNamed(() => import('@/features/board-stream-mappings/pages/BoardStreamSubjectsPage'), 'BoardStreamSubjectsPage');
const StudentConfigPreviewPage = lazyNamed(() => import('@/features/board-stream-mappings/pages/StudentConfigPreviewPage'), 'StudentConfigPreviewPage');
// Level 5
const CourseEligibilityRulesPage = lazyNamed(() => import('@/features/eligibility-index/pages/CourseEligibilityRulesPage'), 'CourseEligibilityRulesPage');
const IndexCalculationRulesPage = lazyNamed(() => import('@/features/eligibility-index/pages/IndexCalculationRulesPage'), 'IndexCalculationRulesPage');
const CourseEvaluationsPage = lazyNamed(() => import('@/features/eligibility-index/pages/CourseEvaluationsPage'), 'CourseEvaluationsPage');
const StudentEligibilityPreviewPage = lazyNamed(() => import('@/features/eligibility-index/pages/StudentEligibilityPreviewPage'), 'StudentEligibilityPreviewPage');
const StudentFindEligibleCoursesPage = lazyNamed(() => import('@/features/eligibility-index/pages/StudentFindEligibleCoursesPage'), 'StudentFindEligibleCoursesPage');
// Level 5.5 — Common Multi-Admission Platform
const MultiAdmissionSetupPage = lazyNamed(() => import('@/features/admissions-platform/pages/MultiAdmissionSetupPage'), 'MultiAdmissionSetupPage');
const StreamRankingPoliciesPage = lazyNamed(() => import('@/features/admissions-platform/pages/StreamRankingPoliciesPage'), 'StreamRankingPoliciesPage');
// Level 6 — Reservation Policies & Automatic Seat Matrix
const ReservationPoliciesPage = lazyNamed(() => import('@/features/reservation-seat-matrix/pages/ReservationPoliciesPage'), 'ReservationPoliciesPage');
const SeatMatrixWorkspacePage = lazyNamed(() => import('@/features/reservation-seat-matrix/pages/SeatMatrixWorkspacePage'), 'SeatMatrixWorkspacePage');
// Level 7 — Rank List Generation & Publication
const RankListWorkspacePage = lazyNamed(() => import('@/features/rank-lists/pages/RankListWorkspacePage'), 'RankListWorkspacePage');
const RankListDetailsPage = lazyNamed(() => import('@/features/rank-lists/pages/RankListDetailsPage'), 'RankListDetailsPage');
// Level 8 — Preferences & Iterative Allotment (IGCVR)
const AllotmentWorkspacePage = lazyNamed(() => import('@/features/allotment/pages/AllotmentWorkspacePage'), 'AllotmentWorkspacePage');
const AllotmentRunResultsPage = lazyNamed(() => import('@/features/allotment/pages/AllotmentRunResultsPage'), 'AllotmentRunResultsPage');
// Level 9 — Admission Confirmation, SBI e-Pay & Joining
const AdmissionConfirmationWorkspacePage = lazyNamed(() => import('@/features/admission-confirmation/pages/AdmissionConfirmationWorkspacePage'), 'AdmissionConfirmationWorkspacePage');
// Level 10 — College Admission, Verification, Spot Admissions & Section Messaging
const CollegeDashboardPage = lazyNamed(() => import('@/features/college-operations/pages/CollegeDashboardPage'), 'CollegeDashboardPage');
const CollegeOperationsWorkspacePage = lazyNamed(() => import('@/features/college-operations/pages/CollegeOperationsWorkspacePage'), 'CollegeOperationsWorkspacePage');
const SectionMessagesPage = lazyNamed(() => import('@/features/college-operations/pages/SectionMessagesPage'), 'SectionMessagesPage');
// Level 11 — Section Administration & Special Admission Routes
const SectionAdminWorkspacePage = lazyNamed(() => import('@/features/section-admin/pages/SectionAdminWorkspacePage'), 'SectionAdminWorkspacePage');
// Level 12 — Post-Third Allotment, Final Register & Exam-Ready Dataset
const PostAllotmentWorkspacePage = lazyNamed(() => import('@/features/post-allotment/pages/PostAllotmentWorkspacePage'), 'PostAllotmentWorkspacePage');

export const router = createBrowserRouter([
  {
    element: withSuspense(<AuthLayout />),
    children: [
      { path: ROUTE_PATHS.LOGIN, element: <LoginPage /> },
      { path: ROUTE_PATHS.REGISTER, element: <StudentRegisterPage /> },
      { path: ROUTE_PATHS.REGISTER_WINDOW, element: <StudentRegisterPage /> },
      { path: ROUTE_PATHS.VERIFY_CONTACT, element: <VerifyContactPage /> },
      { path: ROUTE_PATHS.FORGOT_PASSWORD, element: <ForgotPasswordPage /> },
      { path: ROUTE_PATHS.RESET_PASSWORD, element: <ResetPasswordPage /> },
    ],
  },
  {
    path: ROUTE_PATHS.COLLEGE_HOME,
    element: (
      <ProtectedRoute allowedPortals={['college']}>
        {withSuspense(<CollegeLayout />)}
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <CollegeDashboardPage /> },
      {
        path: 'operations',
        element: <CollegeOperationsWorkspacePage />,
      },
      {
        path: 'admission-confirmation',
        element: <AdmissionConfirmationWorkspacePage />,
      },
      {
        path: 'post-allotment',
        element: <PostAllotmentWorkspacePage />,
      },
      {
        path: 'staff',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.COLLEGE_STAFF_MANAGE}>
            <CollegeStaffManagementPage />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: ROUTE_PATHS.STUDENT_HOME,
    element: (
      <ProtectedRoute allowedPortals={['student']}>
        {withSuspense(<StudentLayout />)}
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <StudentDashboardPage /> },
      {
        path: 'eligible-courses',
        element: <StudentFindEligibleCoursesPage />,
      },
      {
        path: 'options-index-marks',
        element: <StudentOptionsIndexPage />,
      },
      {
        path: 'rank-lists',
        element: <StudentRankListsPage />,
      },
      {
        path: 'allotment',
        element: <StudentAllotmentPage />,
      },
      {
        path: 'corrections',
        element: <StudentCorrectionsPage />,
      },
      {
        path: 'applications/:applicationPublicId',
        element: <StudentApplicationWizardPage />,
      },
      {
        path: 'applications/:applicationPublicId/preview-eligibility',
        element: <StudentEligibilityPreviewPage />,
      },
    ],
  },
  {
    path: '/',
    element: (
      <ProtectedRoute allowedPortals={['admin']}>
        {withSuspense(<AdminLayout />)}
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.DASHBOARD_READ}>
            <DashboardPage />
          </ProtectedRoute>
        ),
      },
      { path: 'profile', element: <ProfilePage /> },
      // Level 1
      {
        path: 'users',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.USERS_READ}>
            <UsersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'users/:publicId',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.USERS_READ}>
            <UserDetailsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'section-staff',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.USERS_READ}>
            <SectionStaffPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'roles',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.ROLES_READ}>
            <RolesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'roles/:publicId',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.ROLES_READ}>
            <RoleDetailsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'academic-years',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.ACADEMIC_YEARS_READ}>
            <AcademicYearsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'system-settings',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.SYSTEM_SETTINGS_READ}>
            <SystemSettingsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'audit-logs',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.AUDIT_LOGS_READ}>
            <AuditLogsPage />
          </ProtectedRoute>
        ),
      },
      // Level 2
      {
        path: 'university-profile',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.UNIVERSITY_PROFILE_READ}>
            <UniversityProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'colleges',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.COLLEGES_READ}>
            <CollegesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'colleges/:publicId',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.COLLEGES_READ}>
            <CollegeDetailsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'college-types',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.COLLEGE_TYPES_MANAGE}>
            <CollegeClassificationsPage mode="college-types" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'management-types',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.MANAGEMENT_TYPES_MANAGE}>
            <CollegeClassificationsPage mode="management-types" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'programme-categories',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.COURSES_READ}>
            <ProgrammeCategoriesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'courses',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.COURSES_READ}>
            <CoursesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'college-course-offerings',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.COLLEGE_COURSE_OFFERINGS_READ}>
            <CollegeCourseOfferingsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'affiliations',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.AFFILIATIONS_READ}>
            <AffiliationsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'course-intakes',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.COURSE_INTAKES_READ}>
            <CourseIntakesPage />
          </ProtectedRoute>
        ),
      },
      // Level 3
      {
        path: 'education-boards',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.EDUCATION_BOARDS_READ}>
            <EducationBoardsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'examination-schemes',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.EXAMINATION_SCHEMES_READ}>
            <ExaminationSchemesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'academic-streams',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.ACADEMIC_STREAMS_READ}>
            <AcademicStreamsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'academic-subjects',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.ACADEMIC_SUBJECTS_READ}>
            <AcademicSubjectsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'board-stream-subjects',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.BOARD_STREAM_SUBJECTS_READ}>
            <BoardStreamSubjectsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'student-config-preview',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.ADMISSION_CONFIG_READ_PUBLIC}>
            <StudentConfigPreviewPage />
          </ProtectedRoute>
        ),
      },
      // Level 4
      {
        path: 'applications',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.APPLICATIONS_READ}>
            <AdminApplicationsPage />
          </ProtectedRoute>
        ),
      },
      // Level 5
      {
        path: 'course-eligibility-rules',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.ELIGIBILITY_RULES_READ}>
            <CourseEligibilityRulesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'index-calculation-rules',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.ELIGIBILITY_RULES_READ}>
            <IndexCalculationRulesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'course-evaluations',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.COURSE_EVALUATIONS_READ}>
            <CourseEvaluationsPage />
          </ProtectedRoute>
        ),
      },
      // Level 5.5 — Common Multi-Admission Platform
      {
        path: 'multi-admission-setup',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.ADMISSION_TYPES_READ}>
            <MultiAdmissionSetupPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'ranking-policies',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.RANKING_POLICIES_READ}>
            <StreamRankingPoliciesPage />
          </ProtectedRoute>
        ),
      },
      // Level 6 — Reservation Policies & Automatic Seat Matrix
      {
        path: 'reservation-policies',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.RESERVATION_POLICY_VIEW}>
            <ReservationPoliciesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'seat-matrix',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.SEAT_MATRIX_VIEW}>
            <SeatMatrixWorkspacePage />
          </ProtectedRoute>
        ),
      },
      // Level 7 — Rank List Generation & Publication
      {
        path: 'rank-lists',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.RANK_LIST_VIEW}>
            <RankListWorkspacePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'rank-lists/:rankListPublicId',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.RANK_LIST_VIEW}>
            <RankListDetailsPage />
          </ProtectedRoute>
        ),
      },
      // Level 8 — Preferences & Iterative Allotment (IGCVR)
      {
        path: 'allotment',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.ALLOTMENT_RUN_VIEW}>
            <AllotmentWorkspacePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'allotment-runs/:runPublicId',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.ALLOTMENT_RESULT_VIEW}>
            <AllotmentRunResultsPage />
          </ProtectedRoute>
        ),
      },
      // Level 9 — Admission Confirmation, SBI e-Pay & Joining
      {
        path: 'admission-confirmation',
        element: (
          <ProtectedRoute
            requiredAnyPermissions={[
              PERMISSIONS.ADMISSION_CONFIRMATION_VIEW,
              PERMISSIONS.DEFECT_MEMO_VIEW,
            ]}
          >
            <AdmissionConfirmationWorkspacePage />
          </ProtectedRoute>
        ),
      },
      // Level 10 — College Operations, Spot Admissions & Section Messaging
      {
        path: 'college-operations',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.COLLEGE_STUDENTS_VIEW}>
            <CollegeOperationsWorkspacePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'section-messages',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.COLLEGE_MESSAGES_MANAGE}>
            <SectionMessagesPage />
          </ProtectedRoute>
        ),
      },
      // Level 11 — Section Administration & Special Admission Routes
      {
        path: 'section-administration',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.SECTION_DASHBOARD_VIEW}>
            <SectionAdminWorkspacePage />
          </ProtectedRoute>
        ),
      },
      // Level 12 — Post-Third Allotment, Final Register & Exam-Ready Dataset
      {
        path: 'post-allotment',
        element: (
          <ProtectedRoute requiredPermission={PERMISSIONS.POST_ALLOTMENT_VIEW}>
            <PostAllotmentWorkspacePage />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to={ROUTE_PATHS.DASHBOARD} replace />,
  },
]);
