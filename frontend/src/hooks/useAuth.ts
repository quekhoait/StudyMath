"use client"

import { useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuthStore } from "@/stores/authStore"
import { logout as apiLogout } from "@/lib/api/auth"
import { ROUTES } from "@/constants/routes"
import type { User } from "@/types"

interface UseAuthReturn {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  isAdmin: boolean
  isTeacher: boolean
  isStudent: boolean
  logout: () => Promise<void>
  initializeAuth: () => Promise<void>
}

/**
 * Hook quản lý xác thực người dùng
 */
export function useAuth(): UseAuthReturn {
  const router = useRouter()
  const { user, token, isLoading, setUser, setToken, logout: storeLogout, initializeAuth } = useAuthStore()

  // Khởi tạo auth khi hook được mount lần đầu
  useEffect(() => {
    if (token && !user) {
      initializeAuth()
    }
  }, [token, user, initializeAuth])

  // Computed properties
  const isAuthenticated = !!token && !!user
  const isAdmin = user?.role === "admin"
  const isTeacher = user?.role === "teacher"
  const isStudent = user?.role === "student"

  /**
   * Đăng xuất: gọi API, xóa state local, chuyển hướng về login
   */
  const logout = useCallback(async () => {
    try {
      await apiLogout()
    } catch {
      // Vẫn logout local dù API lỗi
    } finally {
      storeLogout()
      router.push(ROUTES.LOGIN)
    }
  }, [storeLogout, router])

  return {
    user,
    token,
    isLoading,
    isAuthenticated,
    isAdmin,
    isTeacher,
    isStudent,
    logout,
    initializeAuth,
  }
}
