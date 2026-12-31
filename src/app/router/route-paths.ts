export const ROUTE_PATHS = {
  LOGIN: '/login',
  REGISTER: '/register',
  REGISTER_WINDOW: '/register/:windowPublicId',
  VERIFY_CONTACT: '/verify-contact',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  DASHBOARD: '/',
  PROFILE: '/profile',
  // Level 1
  USERS: '/users',
  USER_DETAILS: '/users/:publicId',
  SECTION_STAFF: '/section-staff',
  ROLES: '/roles',
  ROLE_DETAILS: '/roles/:publicId',
  ACADEMIC_YEARS: '/academic-years',
  SYSTEM_SETTINGS: '/system-settings',
  AUDIT_LOGS: '/audit-logs',
  // Level 2
  UNIVERSITY_PROFILE: '/university-profile',
  COLLEGES: '/colleges',
  COLLEGE_DETAILS: '/colleges/:publicId',
  COLLEGE_TYPES: '/college-types',
  MANAGEMENT_TYPES: '/management-types',
  PROGRAMME_CATEGORIES: '/programme-categories',
  COURSES: '/courses',
  COLLEGE_COURSE_OFFERINGS: '/college-course-offerings',
  AFFILIATIONS: '/affiliations',
  COURSE_INTAKES: '/course-intakes',
  // Level 3
  EDUCATION_BOARDS: '/education-boards',
  EXAMINATION_SCHEMES: '/examination-schemes',
  ACADEMIC_STREAMS: '/academic-streams',
  ACADEMIC_SUBJECTS: '/academic-subjects',
  BOARD_STREAM_SUBJECTS: '/board-stream-subjects',
  STUDENT_CONFIG_PREVIEW: '/student-config-preview',
  // Level 4
  ADMIN_APPLICATIONS: '/applications',
  // Level 5
  COURSE_ELIGIBILITY_RULES: '/course-eligibility-rules',
  INDEX_CALCULATION_RULES: '/index-calculation-rules',
  COURSE_EVALUATIONS: '/course-evaluations',
  // Level 5.5 — Common Multi-Admission Platform
  MULTI_ADMISSION_SETUP: '/multi-admission-setup',
  STREAM_RANKING_POLICIES: '/ranking-policies',
  // Level 6 — Reservation Policies & Automatic Seat Matrix
  RESERVATION_POLICIES: '/reservation-policies',
  SEAT_MATRIX_WORKSPACE: '/seat-matrix',
  // Level 7 — Rank List Generation & Publication
  RANK_LISTS: '/rank-lists',
  RANK_LIST_DETAILS: '/rank-lists/:rankListPublicId',
  // Level 8 — Preferences & Iterative Allotment (IGCVR)
  ALLOTMENT_WORKSPACE: '/allotment',
  ALLOTMENT_RUN_RESULTS: '/allotment-runs/:runPublicId',
  // Level 9 — Admission Confirmation, SBI e-Pay & Joining
  ADMISSION_CONFIRMATION: '/admission-confirmation',
  // Level 10 — College Admission, Verification, Spot Admissions & Section Messaging
  COLLEGE_OPERATIONS: '/college-operations',
  SECTION_MESSAGES: '/section-messages',
  // Level 11 — Section Administration & Special Admission Routes
  SECTION_ADMINISTRATION: '/section-administration',
  // Level 12 — Post-Third Allotment, Final Register & Exam-Ready Dataset
  POST_ALLOTMENT: '/post-allotment',
  // Portals
  COLLEGE_HOME: '/college',
  STUDENT_HOME: '/student',
  STUDENT_ELIGIBLE_COURSES: '/student/eligible-courses',
  STUDENT_OPTIONS_INDEX: '/student/options-index-marks',
  STUDENT_RANK_LISTS: '/student/rank-lists',
  STUDENT_ALLOTMENT: '/student/allotment',
  STUDENT_CORRECTIONS: '/student/corrections',
  STUDENT_APPLICATION_WIZARD: '/student/applications/:applicationPublicId',
  STUDENT_ELIGIBILITY_PREVIEW: '/student/applications/:applicationPublicId/preview-eligibility',
} as const;
