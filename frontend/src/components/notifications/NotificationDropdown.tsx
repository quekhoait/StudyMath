"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Bell,
  BookOpen,
  CheckCheck,
  CheckCircle2,
  Award,
  Sparkles,
  Clock,
  Trash2,
  ExternalLink,
} from "lucide-react"
import { notificationApi, NotificationItem } from "@/lib/api/notification"
import { useWebSocket } from "@/hooks/useWebSocket"

function formatRelativeTime(dateStr: string) {
  if (!dateStr) return ""
  try {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffSec = Math.floor(diffMs / 1000)
    const diffMin = Math.floor(diffSec / 60)
    const diffHour = Math.floor(diffMin / 60)
    const diffDay = Math.floor(diffHour / 24)

    if (diffSec < 45) return "Vừa xong"
    if (diffMin < 60) return `${diffMin} phút trước`
    if (diffHour < 24) return `${diffHour} giờ trước`
    if (diffDay < 7) return `${diffDay} ngày trước`

    return date.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
  } catch {
    return dateStr
  }
}

export function NotificationDropdown() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)

  // Khởi động WebSocket lắng nghe sự kiện real-time
  const { isConnected } = useWebSocket()

  // Fetch danh sách thông báo (tắt polling khi WebSocket đang kết nối ổn định để giảm tải máy chủ)
  const { data, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationApi.getNotifications(30),
    refetchInterval: isConnected ? false : 60000,
  })

  const notifications = data?.notifications || []
  const unreadCount = data?.unread_count || 0

  // Mutation đánh dấu đã đọc
  const readMutation = useMutation({
    mutationFn: (id: number) => notificationApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] })
    },
  })

  // Mutation đánh dấu tất cả đã đọc
  const readAllMutation = useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] })
    },
  })

  // Mutation xóa 1 thông báo
  const deleteMutation = useMutation({
    mutationFn: (id: number) => notificationApi.deleteNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] })
    },
  })

  const handleItemClick = (item: NotificationItem) => {
    if (!item.is_read) {
      readMutation.mutate(item.id)
    }
    setOpen(false)

    // Điều hướng theo ngữ cảnh thông báo
    if (item.type === "new_assignment") {
      router.push("/assignments")
    } else if (item.type === "assignment_submitted") {
      router.push("/admin/assignments")
    } else if (item.type === "assignment_graded") {
      router.push("/assignments")
    }
  }

  const renderIcon = (type: string) => {
    switch (type) {
      case "new_assignment":
        return (
          <div className="h-8 w-8 rounded-xl bg-blue-50 dark:bg-orange-500/15 text-blue-600 dark:text-orange-400 flex items-center justify-center shrink-0 border border-blue-200/60 dark:border-orange-500/30">
            <BookOpen className="h-4 w-4" />
          </div>
        )
      case "assignment_submitted":
        return (
          <div className="h-8 w-8 rounded-xl bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 border border-purple-200/60 dark:border-purple-500/30">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        )
      case "assignment_graded":
        return (
          <div className="h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-200/60 dark:border-emerald-500/30">
            <Award className="h-4 w-4" />
          </div>
        )
      default:
        return (
          <div className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 flex items-center justify-center shrink-0 border border-slate-200 dark:border-neutral-700">
            <Bell className="h-4 w-4" />
          </div>
        )
    }
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200 h-9 w-9 rounded-xl transition-colors"
          title={isConnected ? "Đã kết nối thông báo thời gian thực" : "Thông báo"}
        >
          <Bell className="h-4.5 w-4.5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-xs animate-pulse ring-2 ring-white dark:ring-neutral-900">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
          {unreadCount === 0 && isConnected && (
            <span
              className="absolute bottom-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500"
              title="Real-time WebSocket đang hoạt động"
            />
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-80 sm:w-96 max-h-[85vh] flex flex-col p-0 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 rounded-2xl shadow-xl z-50 text-slate-900 dark:text-neutral-100"
      >
        {/* Header */}
        <div className="p-3.5 border-b border-slate-100 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-neutral-100">Thông báo</h3>
            {unreadCount > 0 && (
              <Badge className="bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0 border-none">
                {unreadCount} mới
              </Badge>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              onClick={() => readAllMutation.mutate()}
              disabled={readAllMutation.isPending}
              className="text-[11px] font-semibold text-indigo-600 dark:text-orange-400 hover:underline flex items-center gap-1 cursor-pointer transition-colors"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Đánh dấu đã đọc
            </button>
          )}
        </div>

        {/* Danh sách thông báo */}
        <div className="flex-1 overflow-y-auto max-h-[60vh] divide-y divide-slate-100 dark:divide-neutral-800/60">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-slate-400 dark:text-neutral-500">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-indigo-600 dark:border-orange-500 border-t-transparent mb-2" />
              <p>Đang tải thông báo...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="h-10 w-10 rounded-2xl bg-slate-50 dark:bg-neutral-800 text-slate-400 dark:text-neutral-500 flex items-center justify-center mx-auto">
                <Bell className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Không có thông báo nào</p>
              <p className="text-[11px] text-slate-400 dark:text-neutral-500 max-w-xs mx-auto px-4">
                Khi có bài tập mới được giao hoặc học sinh nộp bài, bạn sẽ nhận được thông báo tại đây.
              </p>
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                onClick={() => handleItemClick(item)}
                className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer group ${
                  !item.is_read
                    ? "bg-indigo-50/40 dark:bg-orange-500/10 hover:bg-indigo-50/70 dark:hover:bg-orange-500/15"
                    : "hover:bg-slate-50 dark:hover:bg-neutral-800/40"
                }`}
              >
                {renderIcon(item.type)}

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-xs leading-snug line-clamp-1 ${
                        !item.is_read
                          ? "font-bold text-slate-900 dark:text-neutral-50"
                          : "font-medium text-slate-700 dark:text-neutral-300"
                      }`}
                    >
                      {item.title}
                    </p>
                    <span className="text-[10px] text-slate-400 dark:text-neutral-500 shrink-0 whitespace-nowrap flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-neutral-400 leading-relaxed line-clamp-2">
                    {item.message}
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-indigo-600 dark:text-orange-400 font-semibold flex items-center gap-1 group-hover:underline">
                      Xem chi tiết <ExternalLink className="h-2.5 w-2.5" />
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteMutation.mutate(item.id)
                      }}
                      className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 p-1 rounded transition-all"
                      title="Xóa thông báo"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {!item.is_read && (
                  <span className="h-2 w-2 rounded-full bg-indigo-600 dark:bg-orange-500 shrink-0 mt-1.5" />
                )}
              </div>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
