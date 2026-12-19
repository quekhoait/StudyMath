import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/client'

interface ExamCard {
  id: number
  title: string
  grade: number
  difficulty: string
  type: string
  author_name: string | null
  duration_minutes: number
  total_score: number
  questions_count: number
  has_pdf: boolean
}

export function usePublicExams(perPage: number, grade = 'all', difficulty = 'all') {
  return useQuery({
    queryKey: ['exams', 'public', perPage, grade, difficulty],
    staleTime: 30_000,
    queryFn: async (): Promise<ExamCard[]> => {
      const res = await apiClient.get('/exams', {
        params: {
          scope: 'public',
          view: 'cards',
          per_page: perPage,
          grade: grade === 'all' ? undefined : grade,
          difficulty: difficulty === 'all' ? undefined : difficulty,
        },
      })
      return res.data.data.items.map((exam: ExamCard & { pdf_url?: string }) => ({
        ...exam,
        has_pdf: exam.has_pdf ?? Boolean(exam.pdf_url),
      }))
    },
  })
}
