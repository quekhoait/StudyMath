import { apiClient } from "@/lib/api/client"

export interface NotificationItem {
  id: number
  user_id: number
  title: string
  message: string
  type:
    | 'new_assignment'
    | 'assignment_submitted'
    | 'assignment_graded'
    | 'exam_shared'
    | 'exam_approved'
    | 'exam_rejected'
    | 'exam_pending_review'
    | 'system'
  data?: any
  is_read: boolean
  created_at: string
  updated_at?: string
}

export interface NotificationResponse {
  notifications: NotificationItem[]
  unread_count: number
}

export const notificationApi = {
  getNotifications: async (limit: number = 50): Promise<NotificationResponse> => {
    const res = await apiClient.get('/notifications', { params: { limit } })
    return res.data?.data || { notifications: [], unread_count: 0 }
  },

  markAsRead: async (id: number): Promise<{ notification: NotificationItem; unread_count: number }> => {
    const res = await apiClient.patch(`/notifications/${id}/read`)
    return res.data?.data
  },

  markAllAsRead: async (): Promise<{ unread_count: number }> => {
    const res = await apiClient.patch('/notifications/read-all')
    return res.data?.data
  },

  deleteNotification: async (id: number): Promise<{ unread_count: number }> => {
    const res = await apiClient.delete(`/notifications/${id}`)
    return res.data?.data
  },
}
