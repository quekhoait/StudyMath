import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import type { User } from "@/types"
import { getMe } from "@/lib/api/auth"

interface AuthState {
  // State
  user: User | null
  token: string | null
  isLoading: boolean

  // Actions
  setUser: (user: User | null) => void
  setToken: (token: string | null) => void
  setLoading: (loading: boolean) => void
  logout: () => void
  initializeAuth: () => Promise<void>
}

// 7 ngày = 7 * 24 * 60 * 60 giây = 604,800 giây
const SEVEN_DAYS_SEC = 7 * 24 * 60 * 60

const getSevenDaysCookieString = (name: string, value: string) => {
  const expires = new Date(Date.now() + SEVEN_DAYS_SEC * 1000).toUTCString()
  return `${name}=${value}; path=/; max-age=${SEVEN_DAYS_SEC}; expires=${expires}; SameSite=Lax`
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // State khởi tạo
      user: null,
      token: null,
      isLoading: false,

      // Cập nhật thông tin user
      setUser: (user) => {
        set({ user })
        if (typeof window !== "undefined") {
          if (user?.role) {
            document.cookie = getSevenDaysCookieString("auth-role", user.role)
          } else {
            document.cookie = "auth-role=; path=/; max-age=0"
          }
        }
      },

      // Cập nhật token và lưu vào localStorage + cookie (7 ngày) để middleware Next.js đọc được
      setToken: (token) => {
        set({ token })
        if (typeof window !== "undefined") {
          if (token) {
            localStorage.setItem("auth-token", token)
            document.cookie = getSevenDaysCookieString("auth-token", token)
          } else {
            localStorage.removeItem("auth-token")
            document.cookie = "auth-token=; path=/; max-age=0"
          }
        }
      },

      // Cập nhật trạng thái loading
      setLoading: (isLoading) => set({ isLoading }),

      // Đăng xuất - xóa tất cả state
      logout: () => {
        if (typeof window !== "undefined") {
          localStorage.removeItem("auth-token")
          localStorage.removeItem("auth-storage")
          document.cookie = "auth-token=; path=/; max-age=0"
          document.cookie = "auth-role=; path=/; max-age=0"
        }
        set({ user: null, token: null, isLoading: false })
      },

      // Khởi tạo auth từ localStorage khi app load
      initializeAuth: async () => {
        const { token } = get()
        if (!token) {
          set({ isLoading: false })
          return
        }

        if (typeof window !== "undefined") {
          localStorage.setItem("auth-token", token)
          document.cookie = getSevenDaysCookieString("auth-token", token)
        }

        set({ isLoading: true })
        try {
          const user = await getMe()
          set({ user, isLoading: false })
          if (typeof window !== "undefined" && user?.role) {
            document.cookie = getSevenDaysCookieString("auth-role", user.role)
          }
        } catch (err: any) {
          // Chỉ xóa token và logout nếu server xác nhận 401 (token hết hạn hoặc không hợp lệ)
          if (err?.response?.status === 401) {
            if (typeof window !== "undefined") {
              localStorage.removeItem("auth-token")
              localStorage.removeItem("auth-storage")
              document.cookie = "auth-token=; path=/; max-age=0"
              document.cookie = "auth-role=; path=/; max-age=0"
            }
            set({ user: null, token: null, isLoading: false })
          } else {
            // Lỗi mạng hoặc server gián đoạn: vẫn giữ phiên đăng nhập và dữ liệu user đã lưu
            set({ isLoading: false })
          }
        }
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      // Lưu cả token và thông tin user trong 7 ngày
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
)
