export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  STUDENT: {
    DASHBOARD: '/dashboard',
    EXAMS: '/exams',
    EXAM_DETAIL: (id: number) => `/exams/${id}`,
    PRACTICE: (id: number) => `/practice/${id}`,
    ASSIGNMENTS: '/assignments',
    ASSIGNMENT_DETAIL: (id: number) => `/assignments/${id}`,
    STATISTICS: '/statistics',
    AI_TUTOR: '/ai-tutor',
  },
  ADMIN: {
    DASHBOARD: '/admin/dashboard',
    STUDENTS: '/admin/students',
    CLASSES: '/admin/classes',
    QUESTIONS: '/admin/questions',
    EXAMS: '/admin/exams',
    ASSIGNMENTS: '/admin/assignments',
    GRADING: '/admin/grading',
    AI_IMPORT: '/admin/ai-import',
    STATISTICS: '/admin/statistics',
  },
} as const

// Route guards
export const PROTECTED_ROUTES = [
  '/dashboard',
  '/exams',
  '/shared-exams',
  '/assignments',
  '/statistics',
  '/ai-tutor',
  '/practice',
  '/profile',
]

export const ADMIN_ROUTES = ['/admin']

export const GUEST_ONLY_ROUTES = ['/login', '/register']
