export interface User {
  id: number
  name: string
  email: string
  role: 'admin' | 'teacher' | 'student'
  avatar: string | null
  provider: 'local' | 'google'
  google_id: string | null
  is_active: boolean
  email_verified_at: string | null
  created_at: string
  gemini_api_key?: string | null
  has_gemini_api_key?: boolean
  ai_provider?: 'gemini' | 'groq'
  groq_api_key?: string | null
  has_groq_api_key?: boolean
  has_ai_api_key?: boolean
}

export interface SchoolClass {
  id: number
  name: string
  grade: 6 | 7 | 8 | 9
  description: string | null
  teacher_id: number | null
  teacher?: User
  students_count?: number
}

export interface Subject {
  id: number
  name: string
  grade: number
  semester: number | null
  description: string | null
}

export interface Chapter {
  id: number
  subject_id: number
  name: string
  order_index: number
  subject?: Subject
}

export interface Topic {
  id: number
  chapter_id: number
  name: string
  description: string | null
  order_index: number
  chapter?: Chapter
}

export interface QuestionOption {
  id: number
  question_id: number
  label: string
  content: string
  is_correct: boolean
}

export interface Question {
  id: number
  topic_id: number | null
  chapter_id: number | null
  subject_id: number
  created_by: number
  type: 'single' | 'multiple' | 'true_false' | 'true_false_group' | 'short_answer' | 'fill' | 'essay'
  content: string
  difficulty: 'easy' | 'medium' | 'hard' | 'very_hard'
  has_image: boolean
  image_url: string | null
  source: string | null
  ai_generated: boolean
  status: 'draft' | 'pending_review' | 'published' | 'rejected'
  options?: QuestionOption[]
  solution?: { solution: string; steps: any[] | null }
  subject?: Subject
  chapter?: Chapter
  topic?: Topic
}

export interface Exam {
  id: number
  title: string
  description: string | null
  subject_id: number
  created_by: number
  type: 'practice' | 'test' | 'assignment'
  duration_minutes: number
  total_score: number
  difficulty: string
  semester: number | null
  grade: number
  is_public: boolean
  status: 'draft' | 'published' | 'archived'
  questions_count?: number
  questions?: (Question & { pivot: { order_index: number; score: number } })[]
  subject?: Subject
}

export interface Assignment {
  id: number
  title: string
  description: string | null
  exam_id: number | null
  created_by: number
  start_at: string
  due_at: string
  allow_late: boolean
  exam?: Exam
  creator?: User
  submission?: Submission
}

export interface Submission {
  id: number
  assignment_id: number | null
  exam_id: number
  student_id: number
  started_at: string
  submitted_at: string | null
  score: number | null
  status: 'in_progress' | 'submitted' | 'graded'
  is_late: boolean
  file_url: string | null
  answers?: SubmissionAnswer[]
  grade?: Grade
}

export interface SubmissionAnswer {
  id: number
  submission_id: number
  question_id: number
  answer: any
  is_correct: boolean | null
  score: number | null
  feedback: string | null
}

export interface Grade {
  id: number
  submission_id: number
  graded_by: number
  total_score: number
  feedback: string | null
  graded_at: string
  grader?: User
}

export interface ApiResponse<T> {
  data: T
  message?: string
  meta?: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

export interface ApiError {
  message: string
  errors?: Record<string, string[]>
}

export interface LearningStats {
  total_exams_done: number
  total_questions: number
  correct_questions: number
  average_score: number
  accuracy_rate: number
}

// Các type phụ trợ
export type QuestionType = Question['type']
export type QuestionDifficulty = Question['difficulty']
export type QuestionStatus = Question['status']
export type UserRole = User['role']
export type ExamType = Exam['type']
export type ExamStatus = Exam['status']
export type SubmissionStatus = Submission['status']

// Pagination params
export interface PaginationParams {
  page?: number
  per_page?: number
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
}

// Filter params cho câu hỏi
export interface QuestionFilterParams extends PaginationParams {
  subject_id?: number
  chapter_id?: number
  topic_id?: number
  type?: QuestionType
  difficulty?: QuestionDifficulty
  status?: QuestionStatus
  ai_generated?: boolean
}

// Filter params cho đề thi
export interface ExamFilterParams extends PaginationParams {
  subject_id?: number
  grade?: number
  type?: ExamType
  status?: ExamStatus
  is_public?: boolean
}

// Paginated response
export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
    from: number
    to: number
  }
  links: {
    first: string
    last: string
    prev: string | null
    next: string | null
  }
}

// Thống kê chi tiết học sinh
export interface StudentDetailStats {
  total_exams_done: number
  total_questions: number
  correct_questions: number
  average_score: number
  accuracy_rate: number
  scores_by_week: { week: string; avg_score: number; count: number }[]
  scores_by_subject: { subject: string; avg_score: number; count: number }[]
  difficulty_breakdown: {
    difficulty: QuestionDifficulty
    total: number
    correct: number
    rate: number
  }[]
  recent_submissions: Submission[]
}

// Thống kê admin
export interface AdminStats {
  total_students: number
  total_teachers: number
  total_exams: number
  total_questions: number
  total_assignments: number
  pending_grading: number
  submissions_today: number
  active_students_today: number
  activity_by_day: { date: string; submissions: number; students: number }[]
}
