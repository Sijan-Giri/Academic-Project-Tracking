
export const ROUTES = {
  
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  REGISTER_INSTITUTION: '/register-institution',
  GET_STARTED: '/get-started',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  SUPER_ADMIN: '/super-admin',

  DASHBOARD: '/dashboard',
  PROFILE: '/profile',
  NOTIFICATIONS: '/notifications',
  ANNOUNCEMENTS: '/announcements',
  REPORTS: '/reports',
  CHAT: '/chat',
  CHAT_CONVERSATION: (id: string) => `/chat/${id}`,

  MY_PROJECT: '/my-project',
  MY_PROJECT_CREATE: '/my-project/create',
  MY_PROJECT_ABSTRACT: '/my-project/abstract',
  MY_PROJECT_MILESTONES: '/my-project/milestones',
  MY_PROJECT_SUBMISSIONS: '/my-project/submissions',
  MY_TEAM: '/my-team',

  FACULTY_PROJECTS: '/faculty/projects',
  MY_SCHEDULES: '/my-schedules',
  EVALUATION: (scheduleId: string) => `/evaluations/${scheduleId}`,

  COORDINATOR_PROJECTS: '/coordinator/projects',
  COORDINATOR_PROJECT_DETAIL: (id: string) => `/coordinator/projects/${id}`,
  COORDINATOR_TEAMS: '/coordinator/teams',
  COORDINATOR_GUIDES: '/coordinator/guides',
  COORDINATOR_REVIEW_STAGES: '/coordinator/review-stages',
  COORDINATOR_SCHEDULES: '/coordinator/schedules',
  COORDINATOR_ANNOUNCEMENTS: '/coordinator/announcements',

  ADMIN_DEPARTMENTS: '/admin/departments',
  ADMIN_ACADEMIC_YEARS: '/admin/academic-years',
  ADMIN_BATCHES: '/admin/batches',
  ADMIN_SEMESTERS: '/admin/semesters',
  ADMIN_USERS: '/admin/users',
  ADMIN_REVIEW_TEMPLATES: '/admin/review-templates',
  ADMIN_SETTINGS: '/admin/settings',
  ADMIN_BILLING: '/admin/billing',
  ADMIN_AUDIT: '/admin/audit',
} as const;
