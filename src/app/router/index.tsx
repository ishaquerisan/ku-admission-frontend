import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ROUTE_PATHS } from './route-paths';
import { ProtectedRoute } from './ProtectedRoute';
import { PERMISSIONS } from '@/constants/permissions';
import { AuthLayout } from '@/layouts/AuthLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { CollegeLayout } from '@/layouts/CollegeLayout';
import { StudentLayout } from '@/layouts/StudentLayout';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { StudentRegisterPage } from '@/features/auth/pages/StudentRegisterPage';
import { VerifyContactPage } from '@/features/auth/pages/VerifyContactPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { ProfilePage } from '@/features/auth/pages/ProfilePage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { StudentDashboardPage } from '@/features/applications/pages/StudentDashboardPage';
import { StudentApplicationWizardPage } from '@/features/applications/pages/StudentApplicationWizardPage';
import { StudentOptionsIndexPage } from '@/features/applications/pages/StudentOptionsIndexPage';
import { StudentRankListsPage } from '@/features/rank-lists/pages/StudentRankListsPage';
import { StudentAllotmentPage } from '@/features/allotment/pages/StudentAllotmentPage';
import { AdminApplicationsPage } from '@/features/applications/pages/AdminApplicationsPage';
import { UsersPage } from '@/features/users/pages/UsersPage';
import { UserDetailsPage } from '@/features/users/pages/UserDetailsPage';
import { RolesPage } from '@/features/roles-permissions/pages/RolesPage';
import { RoleDetailsPage } from '@/features/roles-permissions/pages/RoleDetailsPage';
import { AcademicYearsPage } from '@/features/academic-years/pages/AcademicYearsPage';
import { SystemSettingsPage } from '@/features/system-settings/pages/SystemSettingsPage';
import { AuditLogsPage } from '@/features/audit-logs/pages/AuditLogsPage';
// Level 2
import { UniversityProfilePage } from '@/features/universities/pages/UniversityProfilePage';
import { CollegesPage } from '@/features/colleges/pages/CollegesPage';
import { CollegeDetailsPage } from '@/features/colleges/pages/CollegeDetailsPage';
import { CollegeStaffManagementPage } from '@/features/colleges/pages/CollegeStaffManagementPage';
import { CollegeClassificationsPage } from '@/features/colleges/pages/CollegeClassificationsPage';
import { ProgrammeCategoriesPage } from '@/features/courses/pages/ProgrammeCategoriesPage';
import { CoursesPage } from '@/features/courses/pages/CoursesPage';
import { CollegeCourseOfferingsPage } from '@/features/college-courses/pages/CollegeCourseOfferingsPage';
import { AffiliationsPage } from '@/features/affiliations/pages/AffiliationsPage';
import { CourseIntakesPage } from '@/features/course-intakes/pages/CourseIntakesPage';
// Level 3
import { EducationBoardsPage } from '@/features/education-boards/pages/EducationBoardsPage';
import { ExaminationSchemesPage } from '@/features/education-boards/pages/ExaminationSchemesPage';
import { AcademicStreamsPage } from '@/features/academic-streams/pages/AcademicStreamsPage';
import { AcademicSubjectsPage } from '@/features/subjects/pages/AcademicSubjectsPage';
import { BoardStreamSubjectsPage } from '@/features/board-stream-mappings/pages/BoardStreamSubjectsPage';
import { StudentConfigPreviewPage } from '@/features/board-stream-mappings/pages/StudentConfigPreviewPage';
// Level 5
import { CourseEligibilityRulesPage } from '@/features/eligibility-index/pages/CourseEligibilityRulesPage';
import { IndexCalculationRulesPage } from '@/features/eligibility-index/pages/IndexCalculationRulesPage';
import { CourseEvaluationsPage } from '@/features/eligibility-index/pages/CourseEvaluationsPage';
import { StudentEligibilityPreviewPage } from '@/features/eligibility-index/pages/StudentEligibilityPreviewPage';
import { StudentFindEligibleCoursesPage } from '@/features/eligibility-index/pages/StudentFindEligibleCoursesPage';
// Level 5.5 — Common Multi-Admission Platform
import { MultiAdmissionSetupPage } from '@/features/admissions-platform/pages/MultiAdmissionSetupPage';
import { StreamRankingPoliciesPage } from '@/features/admissions-platform/pages/StreamRankingPoliciesPage';
// Level 6 — Reservation Policies & Automatic Seat Matrix
import { ReservationPoliciesPage } from '@/features/reservation-seat-matrix/pages/ReservationPoliciesPage';
import { SeatMatrixWorkspacePage } from '@/features/reservation-seat-matrix/pages/SeatMatrixWorkspacePage';
// Level 7 — Rank List Generation & Publication
import { RankListWorkspacePage } from '@/features/rank-lists/pages/RankListWorkspacePage';
import { RankListDetailsPage } from '@/features/rank-lists/pages/RankListDetailsPage';
// Level 8 — Preferences & Iterative Allotment (IGCVR)
import { AllotmentWorkspacePage } from '@/features/allotment/pages/AllotmentWorkspacePage';
import { AllotmentRunResultsPage } from '@/features/allotment/pages/AllotmentRunResultsPage';
// Level 9 — Admission Confirmation, SBI e-Pay & Joining
import { AdmissionConfirmationWorkspacePage } from '@/features/admission-confirmation/pages/AdmissionConfirmationWorkspacePage';
// Level 10 — College Admission, Verification, Spot Admissions & Section Messaging
import { CollegeDashboardPage } from '@/features/college-operations/pages/CollegeDashboardPage';
import { CollegeOperationsWorkspacePage } from '@/features/college-operations/pages/CollegeOperationsWorkspacePage';

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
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
        <CollegeLayout />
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
        <StudentLayout />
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
        <AdminLayout />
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
          <ProtectedRoute requiredPermission={PERMISSIONS.ADMISSION_CONFIRMATION_VIEW}>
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
    ],
  },
  {
    path: '*',
    element: <Navigate to={ROUTE_PATHS.DASHBOARD} replace />,
  },
]);
