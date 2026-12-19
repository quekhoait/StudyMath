import { useQuery } from '@tanstack/react-query'
import { usePathname } from 'next/navigation'
import { apiClient } from '@/lib/api/client'
import { useAuthStore } from '@/stores/authStore'

export function useStudentStats(view: 'summary' | 'full' | 'streak') {
  const userId = useAuthStore((state) => state.user?.id)
  const pathname = usePathname()
  return useQuery({
    queryKey: ['student-stats', userId, view, view === 'streak' ? pathname : null],
    enabled: !!userId,
    gcTime: view === 'streak' ? 30_000 : 0,
    staleTime: view === 'streak' ? 30_000 : 0,
    queryFn: async () => {
      if (view === 'streak') {
        const res = await apiClient.get('/statistics/streak')
        return { streak: res.data.data }
      }
      const res = await apiClient.get('/statistics/my', { params: { view } })
      return res.data.data
    },
  })
}
