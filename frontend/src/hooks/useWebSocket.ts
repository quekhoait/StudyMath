"use client"

import { useEffect, useRef, useState } from "react"
import { useAuthStore } from "@/stores/authStore"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

export function useWebSocket() {
  const { token, user } = useAuthStore()
  const queryClient = useQueryClient()
  const wsRef = useRef<WebSocket | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const retryAttemptRef = useRef(0)

  useEffect(() => {
    // Chỉ kết nối khi người dùng đã đăng nhập và có token
    if (!token || !user) {
      if (wsRef.current) {
        wsRef.current.close()
        wsRef.current = null
      }
      setIsConnected(false)
      return
    }

    let isMounted = true

    const getWsUrl = () => {
      if (process.env.NEXT_PUBLIC_WS_URL) {
        return `${process.env.NEXT_PUBLIC_WS_URL}?token=${encodeURIComponent(token)}`
      }
      if (process.env.NEXT_PUBLIC_API_URL) {
        const cleanApi = process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, "")
        const wsScheme = cleanApi.startsWith("https") ? "wss" : "ws"
        const host = cleanApi.replace(/^https?:\/\//, "")
        return `${wsScheme}://${host}/ws?token=${encodeURIComponent(token)}`
      }
      return `ws://localhost:8000/ws?token=${encodeURIComponent(token)}`
    }

    const connect = () => {
      try {
        const url = getWsUrl()
        const ws = new WebSocket(url)
        wsRef.current = ws

        ws.onopen = () => {
          if (!isMounted) return
          retryAttemptRef.current = 0
          setIsConnected(true)

          // Gửi tin nhắn xác thực dự phòng
          ws.send(JSON.stringify({ type: "authenticate", token }))

          // Gửi ping định kỳ mỗi 30s giữ kết nối sống
          if (pingIntervalRef.current) clearInterval(pingIntervalRef.current)
          pingIntervalRef.current = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "ping" }))
            }
          }, 30000)
        }

        ws.onmessage = (event) => {
          if (!isMounted) return
          try {
            const data = JSON.parse(event.data)

            if (data.type === "notification" && data.notification) {
              const notif = data.notification

              // Hiển thị Toast thông báo tức thời
              if (notif.type === "new_assignment") {
                toast.info(notif.title, {
                  description: notif.message,
                  duration: 6000,
                  icon: "📚",
                })
              } else if (notif.type === "assignment_submitted") {
                toast.success(notif.title, {
                  description: notif.message,
                  duration: 7000,
                  icon: "📝",
                })
              } else if (notif.type === "assignment_graded") {
                toast.success(notif.title, {
                  description: notif.message,
                  duration: 6000,
                  icon: "⭐",
                })
              } else {
                toast.info(notif.title, {
                  description: notif.message,
                  duration: 5000,
                })
              }

              // Làm mới cache React Query
              queryClient.invalidateQueries({ queryKey: ["notifications"] })
              queryClient.invalidateQueries({ queryKey: ["assignments"] })
              queryClient.invalidateQueries({ queryKey: ["class-assignments"] })
              queryClient.invalidateQueries({ queryKey: ["classes"] })
            }
          } catch (err) {
            console.error("[WebSocket] Lỗi xử lý message:", err)
          }
        }

        ws.onerror = (err) => {
          console.warn("[WebSocket] Kết nối gặp sự cố:", err)
        }

        ws.onclose = () => {
          if (!isMounted) return
          setIsConnected(false)
          if (pingIntervalRef.current) {
            clearInterval(pingIntervalRef.current)
            pingIntervalRef.current = null
          }

          // Exponential Backoff (2s -> 4s -> 8s -> 16s -> tối đa 30s) tránh spam server khi mất kết nối
          if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current)
          const backoffMs = Math.min(2000 * Math.pow(2, retryAttemptRef.current), 30000)
          retryAttemptRef.current += 1
          reconnectTimeoutRef.current = setTimeout(() => {
            if (isMounted && token) {
              connect()
            }
          }, backoffMs)
        }
      } catch (err) {
        console.error("[WebSocket] Không thể khởi tạo kết nối:", err)
      }
    }

    connect()

    return () => {
      isMounted = false
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current)
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current)
      if (wsRef.current) {
        wsRef.current.close()
        wsRef.current = null
      }
    }
  }, [token, user?.id, queryClient])

  return { isConnected }
}
